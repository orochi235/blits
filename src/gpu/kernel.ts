import { production } from '../warn.js';
import { Col, ROW } from './columns.js';
import type { Runner } from './runner.js';
import { prefixed, unused } from './wgsl/authored.js';
import { type ChannelCode, helpersOf, roleLerpWgsl } from './wgsl/channels.js';
import { type Diagnostic, SEVERITIES } from './wgsl/directives.js';
import { EASING_WGSL, MOTION_EASING_WGSL } from './wgsl/easing.js';
import { literal } from './wgsl/literal.js';
import { memberOf } from './wgsl/members.js';
import { CLOCK_WGSL, FADE_WGSL, NONE, TAKE_WGSL } from './wgsl/timing.js';

/** The most roles one frame's GPU voices may play; a frame with more keeps its channels on the CPU. */
export const MAX_ROLES = 8;
/** Invocations per workgroup. */
export const GROUP = 64;

/** The workgroups a dispatch takes in one dimension where the device says nothing larger. */
export const MOST_GROUPS = 65_535;

/**
 * The workgroups a fold over `n` subjects dispatches, `[x, y]`: in rows of at most `most`, which the
 * kernel numbers its subjects across.
 */
export function groupsFor(n: number, most = MOST_GROUPS): [number, number] {
  const groups = Math.ceil(n / GROUP);
  const x = Math.min(groups, most);
  return [x, x === 0 ? 0 : Math.ceil(groups / x)];
}

/** A channel the kernel folds, and where its values land in the output buffer. */
export interface Output {
  readonly name: string;
  readonly axes: number;
  /** The axes of the channels before it: its values start at `start × n` f32s over `n` subjects. */
  readonly start: number;
  readonly bounds?: ChannelCode['bounds'];
  readonly maskingRest?: ChannelCode['maskingRest'];
}

export interface Overflow {
  readonly rules: readonly NonNullable<ChannelCode['ordered']>[];
}

/** A kernel folds any number of subjects: the count reaches it in `frame.y`. */
export interface Kernel {
  readonly code: string;
  readonly outputs: readonly Output[];
  /** f32s each subject takes in the output buffer, before the overflow flags. */
  readonly axes: number;
  /** The overflow flags, one u32 a rule, after every subject's values. */
  readonly overflow?: Overflow;
  /** The subject fields, in the order each subject's take them in the subjects buffer. */
  readonly fields: readonly string[];
}

/** Where `o`'s values start in a fold over `n` subjects, in f32s. */
export const offsetOf = (o: Output, n: number) => o.start * n;

/** Where `k`'s overflow flags start in a fold over `n` subjects, in f32s. */
export const flagsOffsetOf = (k: Kernel, n: number) => k.axes * n;

/** The f32s `k`'s output buffer holds in a fold over `n` subjects. */
export const sizeOf = (k: Kernel, n: number) => k.axes * n + (k.overflow?.rules.length ?? 0);

/** A name WGSL takes as an identifier, once prefixed as `memberOf` prefixes the ones it reserves. */
export const IDENT = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;

const ty = (axes: number) => (axes === 1 ? 'f32' : `array<f32, ${axes}>`);
/** How many numbers a voice's value for a channel takes. */
const inputOf = (c: ChannelCode | undefined) => c?.input ?? c?.axes ?? 1;
const arr = (axes: number, e: string) => (axes === 1 ? `array<f32, 1>(${e})` : e);

/**
 * The compute shader folding `channels` from `runners` for as many subjects as `frame.y` says: one
 * invocation per subject, taking each voice's clock, reach and fade for that subject, gathering roles in a first
 * pass over the table and folding every voice in voice order in a second, a role at the place of
 * its first member showing for the subject.
 */
export function kernel(
  runners: readonly Runner[],
  channels: ReadonlyMap<string, ChannelCode>,
  /** Every channel a runner may write, folded this frame or not, so each output has its type. */
  types: ReadonlyMap<string, ChannelCode> = channels,
): Kernel {
  const fields = [...new Set(runners.flatMap((r) => r.fields))].sort();
  const outputs: Output[] = [];
  let size = 0;
  for (const [name, c] of channels) {
    outputs.push({
      name,
      axes: c.axes,
      start: size,
      ...(c.bounds === undefined ? {} : { bounds: c.bounds }),
      ...(c.maskingRest === undefined ? {} : { maskingRest: c.maskingRest }),
    });
    size += c.axes;
  }
  const overflow = production()
    ? []
    : outputs.flatMap(({ name }, channel) => {
        const rule = channels.get(name)?.ordered;
        return rule === undefined ? [] : [{ rule, channel }];
      });
  const flags = new Map(overflow.map(({ channel }, i) => [channel, `${size}u * frame.y + ${i}u`]));
  const atomic = overflow.length > 0;
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l);
  add(
    `struct Subject { ${fields.length === 0 ? 'pad_: f32,' : fields.map((_, i) => `field_${i}: f32,`).join(' ')} }`,
  );
  add('@group(0) @binding(0) var<storage, read> subjects: array<Subject>;');
  add('@group(0) @binding(1) var<storage, read> table: array<f32>;');
  add('@group(0) @binding(2) var<storage, read> values: array<f32>;');
  add('@group(0) @binding(3) var<uniform> frame: vec4u;');
  add(
    `@group(0) @binding(4) var<storage, read_write> outv: array<${atomic ? 'atomic<u32>' : 'f32'}>;`,
  );
  add('@group(0) @binding(5) var<storage, read> persub: array<f32>;');
  const codes = [...channels.values()];
  const directives = new Map<string, string | Diagnostic>();
  const sources = runners.flatMap((r) => r.authored?.source ?? []);
  /**
   * Each set of authored helpers once, under the scope every patch sharing it calls them by. Helpers
   * with a module-scope `var` are each patch's own, keyed by its runner, so no other patch's body
   * reads or writes that variable.
   */
  const scopes = new Map<string | Runner, { scope: string; helpers: string }>();
  const bodies = runners.map((r) => {
    if (r.authored === undefined) return prefixed(r.wgsl);
    for (const directive of r.authored.directives) {
      if (typeof directive === 'string') {
        directives.set(directive, directive);
        continue;
      }
      const key = `diagnostic:${directive.rule}`;
      const had = directives.get(key);
      if (
        typeof had !== 'object' ||
        SEVERITIES.indexOf(directive.severity) < SEVERITIES.indexOf(had.severity)
      )
        directives.set(key, directive);
    }
    const key = r.authored.stateful ? r : r.authored.helpers;
    const shared = scopes.get(key);
    const scope = shared?.scope ?? unused(`blits_${r.key.replace(':', '_')}_`, sources);
    const { helpers, body } = r.authored.scoped(scope);
    if (shared === undefined) scopes.set(key, { scope, helpers });
    return body;
  });
  lines.unshift(
    ...[...directives.values()].map((directive) =>
      typeof directive === 'string'
        ? directive
        : `diagnostic(${directive.severity},${directive.rule});`,
    ),
  );
  const helpers = [
    EASING_WGSL,
    MOTION_EASING_WGSL,
    CLOCK_WGSL,
    FADE_WGSL,
    TAKE_WGSL,
    ...codes.flatMap((c) => helpersOf(c.helpers)),
    ...runners.flatMap((r) => helpersOf(r.helpers)),
    ...[...scopes.values()].map((scope) => scope.helpers),
  ];
  for (const h of new Set(helpers.filter((h) => h !== ''))) add(h);
  const running = outputs.map((o) => channels.get(o.name)?.finish !== undefined);
  const accOf = (c: number, axes: number) => `array<${running[c] ? 'vec3f' : 'f32'}, ${axes}>`;
  const foldFlags = (c: number) => (running[c] ? `, bitcast<u32>(table[o + ${Col.FLAGS}u])` : '');
  outputs.forEach((o, c) => {
    const code = channels.get(o.name) as ChannelCode;
    const flag = flags.get(c);
    add(
      `fn fold_${c}(into: ${accOf(c, o.axes)}, v: array<f32, ${inputOf(code)}>, w: f32${running[c] ? ', flags: u32' : ''}) -> ${accOf(c, o.axes)} {`,
      '  var acc = into;',
      flag === undefined || code.ordered === undefined
        ? ''
        : `  if (w > 0.0 && u32(acc[1]) >= ${code.ordered.layers}u && blits_coverage(v[3], blits_free_tag(v[3], vec3f(v[0], v[1], v[2]))) > 0.0) { atomicStore(&outv[${flag}], 1u); }`,
      `  ${code.fold}`,
      '  return acc;',
      '}',
    );
  });
  const members = runners.map((r) => (name: string) => memberOf(name, r.authored?.memberPrefix));
  const subjects = runners.map((r, i) => {
    const member = members[i] as (name: string) => string;
    const empty = `${r.authored?.memberPrefix ?? 'blits_'}pad: f32,`;
    const fieldsOfRunner = r.fields.map((name) => `${member(name)}: f32,`).join(' ');
    add(`struct Subject_${i} { ${fieldsOfRunner || empty} }`);
    const args = r.fields.map((name) => `subject.field_${fields.indexOf(name)}`);
    return `Subject_${i}(${args.join(', ') || '0.0'})`;
  });
  runners.forEach((r, i) => {
    const member = members[i] as (name: string) => string;
    const writes = r.writes.map((n) => ({ n, axes: inputOf(types.get(n)) }));
    add(`struct Out_${i} { ${writes.map((w) => `${member(w.n)}: ${ty(w.axes)},`).join(' ')} }`);
    add(
      `fn run_${i}(phase: f32, pass_index: i32, subject: Subject_${i}, blits_base: u32, blits_sub: u32, lag: ${r.motionLag ? 'vec2f' : 'f32'}) -> Out_${i} {`,
    );
    add(`  var out: Out_${i};`, `  ${bodies[i]}`, '  return out;', '}');
  });
  const index = new Map(outputs.map((o, c) => [o.name, c]));
  const arms = (body: (name: string, c: number, axes: number, read: string) => string) =>
    runners
      .map((r, i) => {
        const inner = r.writes
          .map((n, j) => {
            if (!index.has(n)) return '';
            const member = members[i] as (name: string) => string;
            const axes = inputOf(channels.get(n));
            const b = body(n, index.get(n) as number, axes, arr(axes, `d.${member(n)}`));
            const f = r.flags?.[j];
            return f === undefined
              ? b
              : `if (values[base + ${j}u] > 0.0 && persub[sub + i * ${r.stride ?? 0}u + ${f}u] > 0.0) { ${b} }`;
          })
          .filter((b) => b !== '')
          .join(' ');
        const sub = r.stride ? `sub + i * ${r.stride}u` : '0u';
        const lag = r.motionLag ? 'tk.clock_lag' : 'tk.lag';
        return `      case ${i}u: { let d = run_${i}(tk.phase, tk.pass_index, ${subjects[i]}, base, ${sub}, ${lag}); ${inner} }`;
      })
      .join('\n');
  add(
    `@compute @workgroup_size(${GROUP})`,
    'fn main(@builtin(global_invocation_id) id: vec3u, @builtin(num_workgroups) groups: vec3u) {',
  );
  add(
    `  let i = id.x + id.y * groups.x * ${GROUP}u;`,
    '  if (i >= frame.y) { return; }',
    '  let subject = subjects[i];',
  );
  outputs.forEach((o, c) => {
    const rest = (channels.get(o.name) as ChannelCode).rest.map((x) =>
      running[c] ? `vec3f(${literal(x)}, 0.0, 0.0)` : literal(x),
    );
    add(`  var acc_${c} = ${accOf(c, o.axes)}(${rest.join(', ')});`);
    add(
      `  var rv_${c}: array<array<f32, ${inputOf(channels.get(o.name))}>, ${MAX_ROLES}>;`,
      `  var rt_${c}: array<f32, ${MAX_ROLES}>;`,
    );
  });
  const read = [
    `    let o = k * ${ROW}u;`,
    `    let role = u32(table[o + ${Col.ROLE}u]);`,
    `    let base = bitcast<u32>(table[o + ${Col.VALUES}u]);`,
    `    let sub = bitcast<u32>(table[o + ${Col.SUB}u]);`,
  ];
  const none = `${NONE}u`;
  add(`  var lead = array<u32, ${MAX_ROLES}>(${Array(MAX_ROLES).fill(none).join(', ')});`);
  add('  for (var k = 0u; k < frame.x; k++) {', ...read);
  add(
    '    if (role == 0u) { continue; }',
    '    let tk = blits_take(o, i);',
    '    if (!tk.shows) { continue; }',
    '    let r = role - 1u;',
    // A member at weight 0 still leads its role, as on the CPU.
    `    if (lead[r] == ${none}) { lead[r] = k; }`,
    '    let w = tk.w;',
    '    if (!(w > 0.0)) { continue; }',
    `    switch u32(table[o + ${Col.SHADER}u]) {`,
  );
  add(
    arms(
      (n, c, axes, read) =>
        `{ let v = ${read}; let t = rt_${c}[r]; let total = t + w; if (t == 0.0) { rv_${c}[r] = v; } else { ${roleLerpWgsl(channels.get(n), axes, `rv_${c}[r]`)} } rt_${c}[r] = total; }`,
    ),
  );
  add('      default: {}', '    }', '  }');
  add('  for (var k = 0u; k < frame.x; k++) {', ...read);
  add('    if (role != 0u) {', '      let r = role - 1u;', '      if (lead[r] == k) {');
  outputs.forEach((_, c) => {
    add(
      `        if (rt_${c}[r] > 0.0) { acc_${c} = fold_${c}(acc_${c}, rv_${c}[r], min(rt_${c}[r], table[o + ${Col.GAIN}u])${foldFlags(c)}); }`,
    );
  });
  add(
    '      }',
    '      continue;',
    '    }',
    '    let tk = blits_take(o, i);',
    '    let w = tk.w;',
    '    if (!tk.shows || !(w > 0.0)) { continue; }',
    `    switch u32(table[o + ${Col.SHADER}u]) {`,
  );
  add(arms((_n, c, _axes, read) => `acc_${c} = fold_${c}(acc_${c}, ${read}, w${foldFlags(c)});`));
  add('      default: {}', '    }', '  }');
  outputs.forEach((o, c) => {
    const { bounds: b, finish } = channels.get(o.name) as ChannelCode;
    if (finish !== undefined)
      add(`  let finished_${c} = array<f32, ${o.axes}>(${finish(`acc_${c}`)});`);
    const value = `${finish === undefined ? 'acc' : 'finished'}_${c}[a]`;
    const v = b === undefined ? value : `clamp(${value}, ${literal(b[0])}, ${literal(b[1])})`;
    const at = `${o.start}u * frame.y + i * ${o.axes}u + a`;
    const store = atomic ? `atomicStore(&outv[${at}], bitcast<u32>(${v}));` : `outv[${at}] = ${v};`;
    add(`  for (var a = 0u; a < ${o.axes}u; a++) { ${store} }`);
  });
  add('}');
  return {
    code: lines.join('\n'),
    outputs,
    axes: size,
    fields,
    ...(atomic ? { overflow: { rules: overflow.map(({ rule }) => rule) } } : {}),
  };
}
