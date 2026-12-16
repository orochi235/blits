import { createHistory as tape } from '@weasel-js/history';
import { kit, last, max, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { slew } from '../../../src/engine/mix/signals/follow.js';
import { input } from '../../../src/engine/mix/signals/signals.js';
import type {
  Easing,
  Finder,
  Handle,
  Mix,
  MixOptions,
  OwnerHandle,
  Patch,
  Signal,
  VoiceSpec,
} from '../../../src/types.js';
import { angle } from '../../../src/values/geometry/rotation.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { rng } from './rng.js';

/**
 * Random programs whose every host callback is counted, played three ways: plain, with one call
 * throwing once (`throwing`), and with some calls reading the mix and ignoring the answer
 * (`peeking`). The host makes a call that threw again. Every reading must match the plain run's.
 */

type Rng = ReturnType<typeof rng>;

interface Pose {
  a: number;
  b: number;
  c: number;
  p: number[];
  h: number;
  k?: number;
}
interface Part {
  id: number;
}
const K = () =>
  kit<Pose>({
    a: sum(),
    b: mul(),
    c: max({ bounds: [0, 3] }),
    p: vec(2, sum()),
    h: angle(),
    k: last(),
  });

export const KINDS = [
  'patch',
  'ease',
  'from',
  'target',
  'stagger',
  'weight',
  'reduce',
  'finder',
  'fit',
] as const;
export type Kind = (typeof KINDS)[number];

export interface CallbackOptions {
  /** Keep history with a tape, read back with `project`, and seek the mix. */
  history?: boolean;
  /** Put voices under owners and spans. */
  owners?: boolean;
  /** Put followers under owners and spans too. */
  followers?: boolean;
  /**
   * Leave some subjects out of some frames. For throws alone: a read inside a callback of a subject the
   * host has left out is the first to meet it, which may rightly change what follows.
   */
  sparse?: boolean;
}

type PatchDesc =
  | { kind: 'fn'; dur: number; k: number; wide: boolean }
  | { kind: 'step'; k: number }
  | { kind: 'keys'; dur: number; v: number[]; ease: boolean; pick: boolean }
  | {
      kind: 'tween' | 'spring' | 'glide';
      ch: 'a' | 'b' | 'h';
      from: number;
      to: number;
    };

interface CueOp {
  op: 'cue';
  patch: PatchDesc;
  subjects?: number[];
  target?: number;
  stagger?: number;
  weight?: { kind: 'plain' | 'told' | 'slew' | 'within'; k: number } | number;
  fade?: { in: number; out: number; ease: boolean };
  loop?: true | 2;
  rate?: number;
  start?: number;
  freeze?: 'before' | 'after' | 'both';
  role?: string;
  current?: true;
  after?: number;
  owner?: number;
  remap?: true;
}
interface BlendOp {
  op: 'blend';
  patches: PatchDesc[];
  k: number;
}
interface OwnOp {
  op: 'own';
  span: boolean;
  rate: number;
  weight: number;
  duration?: number;
}
interface HandleOp {
  op:
    | 'fade'
    | 'fadeSub'
    | 'rise'
    | 'weight'
    | 'rate'
    | 'ramp'
    | 'seek'
    | 'to'
    | 'push'
    | 'rest'
    | 'owner'
    | 'drop'
    | 'touch'
    | 'told'
    | 'mrate'
    | 'mseek'
    | 'mute';
  at: number;
  part: number;
  x: number;
  y: number;
}
type Op = CueOp | BlendOp | OwnOp | HandleOp;
interface Frame {
  t: number;
  ops: Op[];
  order: number[];
  reduced: boolean;
  pull: boolean;
  inert: boolean;
}
export interface Program {
  seed: number;
  options: CallbackOptions;
  parts: number;
  frames: Frame[];
}

const pickPatch = (r: Rng): PatchDesc => {
  const kind = r.pick(['fn', 'fn', 'keys', 'keys', 'tween', 'spring', 'glide', 'step'] as const);
  if (kind === 'fn') return { kind, dur: r.pick([0, 200, 500]), k: 1 + r.i(5), wide: r.p(0.5) };
  if (kind === 'step') return { kind, k: 1 + r.i(5) };
  if (kind === 'keys')
    return {
      kind,
      dur: r.pick([100, 300, 600]),
      v: Array.from({ length: 6 }, () => r.i(16) / 8),
      ease: r.p(0.6),
      pick: r.p(0.2),
    };
  return {
    kind,
    ch: r.pick(['a', 'b', 'h'] as const),
    from: r.i(16) / 8,
    to: r.i(16) / 8,
  };
};

/** Makes a cue one a span can fit: it ends, plays forward, and takes no start of its own. */
function fitted(op: CueOp, r: Rng): void {
  if (op.patch.kind === 'step' || (op.patch.kind === 'fn' && op.patch.dur === 0))
    op.patch = { kind: 'fn', dur: 200, k: op.patch.k, wide: r.p(0.5) };
  else if (op.patch.kind === 'spring' || op.patch.kind === 'glide')
    op.patch = { ...op.patch, kind: 'tween' };
  if (op.loop === true) op.loop = 2;
  if (op.subjects === undefined) op.stagger = undefined;
  if (op.rate === 0) op.rate = undefined;
}

/** The program `seed` makes under `options`: pure data, so it can be printed and shrunk. */
export function program(seed: number, options: CallbackOptions = {}): Program {
  const r = rng(seed * 7919 + 13);
  // Its own, so a sparse program is the full one with reads left out.
  const left = rng(seed * 7919 + 17);
  const parts = 2 + r.i(6);
  const frames: Frame[] = [];
  let t = r.pick([0, 1000]);
  let voices = 0;
  /** By owner, whether it is a span. */
  const owners: boolean[] = [];
  const cue = (): CueOp => {
    const op: CueOp = { op: 'cue', patch: pickPatch(r) };
    const named = r.p(0.45);
    if (named) op.subjects = Array.from({ length: r.pick([1, 1, 2, 3]) }, () => r.i(parts));
    else if (r.p(0.3)) op.target = r.i(2);
    if (r.p(0.3)) op.loop = r.pick([true, 2] as const);
    // A finite voice over every subject ends by the stagger of those it has met, so a read that
    // meets one sooner may move its end, as the docs say. Only voices that can't show it stagger.
    if ((named || op.loop === true) && r.p(0.35)) op.stagger = r.pick([20, 60]);
    const w = r.f();
    if (w < 0.2) op.weight = { kind: 'plain', k: 1 + r.i(4) };
    else if (w < 0.35) op.weight = { kind: 'told', k: 1 + r.i(4) };
    else if (w < 0.45) op.weight = { kind: 'slew', k: 1 + r.i(4) };
    else if (w < 0.6) op.weight = { kind: 'within', k: 1 + r.i(4) };
    else if (w < 0.7) op.weight = r.i(5) / 4;
    if (r.p(0.35))
      op.fade = {
        in: r.pick([0, 100, 200]),
        out: r.pick([0, 100, 300]),
        ease: r.p(0.5),
      };
    if (r.p(0.15)) op.rate = r.pick([0.5, 2, 0]);
    if (r.p(0.15)) op.freeze = r.pick(['before', 'after', 'both'] as const);
    if (r.p(0.2)) op.role = r.pick(['x', 'y']);
    if (op.patch.kind === 'keys' && r.p(0.2)) op.current = true;
    if ((op.patch.kind === 'fn' || op.patch.kind === 'keys') && r.p(0.1)) op.remap = true;
    // Left out unless asked for, so the seeds pinned before they were allowed keep their programs.
    const slews = !options.followers && typeof op.weight === 'object' && op.weight.kind === 'slew';
    if (owners.length > 0 && !slews && r.p(0.6)) {
      op.owner = r.i(owners.length);
      if (owners[op.owner]) fitted(op, r);
    } else if (voices > 0 && r.p(0.1)) op.after = r.i(voices);
    else if (r.p(0.15)) op.start = t + r.pick([0, 50, 200]);
    voices++;
    return op;
  };
  const count = 5 + r.i(12);
  for (let f = 0; f < count; f++) {
    const ops: Op[] = [];
    const k = f === 0 ? 2 + r.i(3) : r.i(3);
    if (options.owners && f === 0) {
      ops.push({ op: 'own', span: false, rate: 1, weight: 1 });
      ops.push({
        op: 'own',
        span: true,
        rate: 1,
        weight: 1,
        duration: r.pick([300, 800]),
      });
      owners.push(false, true);
    }
    for (let j = 0; j < k; j++) {
      if (f === 0 || r.p(0.4)) {
        ops.push(cue());
        continue;
      }
      if (r.p(0.08)) {
        ops.push({
          op: 'blend',
          patches: [pickPatch(r), pickPatch(r)],
          k: 1 + r.i(4),
        });
        voices += 2;
        continue;
      }
      if (options.owners && r.p(0.15)) {
        const span = r.p(0.5);
        ops.push({
          op: 'own',
          span,
          rate: r.pick([1, 0.5, 2]),
          weight: r.pick([1, 0.5]),
          ...(r.p(0.5) && { duration: r.pick([200, 600]) }),
        });
        owners.push(span);
        continue;
      }
      const op = r.pick([
        'fade',
        'fadeSub',
        'rise',
        'weight',
        'rate',
        'ramp',
        'seek',
        'to',
        'push',
        'rest',
        'drop',
        'touch',
        'told',
        'mute',
        ...(options.owners ? (['owner', 'owner', 'owner'] as const) : []),
        ...(options.history ? (['mrate', 'mseek', 'mseek'] as const) : []),
      ] as const);
      ops.push({ op, at: r.i(64), part: r.i(parts), x: r.f(), y: r.f() });
    }
    const order = Array.from({ length: parts }, (_, i) => i);
    for (let i = parts - 1; i > 0; i--) {
      const j = r.i(i + 1);
      [order[i], order[j]] = [order[j] as number, order[i] as number];
    }
    frames.push({
      t,
      ops,
      order: options.sparse ? order.filter(() => left.p(0.6)) : order,
      reduced: r.p(0.08),
      pull: r.p(0.3),
      inert: r.p(0.2),
    });
    t += r.pick([0, 16, 16, 33, 100, 250]);
  }
  return { seed, options, parts, frames };
}

/** What a run does inside its callbacks. */
export interface Meddle {
  /** Throws from the `nth` call to a callback of this kind, counted from 1. */
  throws?: { kind: Kind; nth: number };
  /** Reads the mix from about one callback in four, chosen by this seed. */
  peeks?: {
    seed: number;
    only?: ReadonlySet<number>;
    kinds?: ReadonlySet<Kind>;
  };
}

/** The one throw a run makes, which the host catches and answers by making its call again. */
export class Boom extends Error {}

export interface Run {
  out: string[];
  /** How many times each kind was called. */
  calls: Record<Kind, number>;
  /** Where the throw was caught, if one was made. */
  caught: string | undefined;
  /** The calls that read the mix, each by its count over every kind, with what it was and read. */
  peeked: Map<number, string>;
}

/** What a run leaves out, by name: `f.j` for op j of frame f, `fpi` for its probe of part i, `f` + `x` for the pull and the rest of its end. */
type Dropped = ReadonlySet<string>;

const show = (v: unknown): unknown =>
  Object.is(v, -0)
    ? '-0'
    : typeof v === 'number' && !Number.isFinite(v)
      ? String(v)
      : Array.isArray(v)
        ? v.map(show)
        : v;
const snap = (p: Pose): string =>
  JSON.stringify([p.a, p.b, p.c, p.p, p.h, p.k ?? null].map((v) => show(v)));

export function play(
  p: Program,
  lanes: boolean,
  meddle: Meddle = {},
  drop: Dropped = new Set(),
): Run {
  const calls = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
  const out: string[] = [];
  const peeked = new Map<number, string>();
  let caught: string | undefined;
  let total = 0;
  let depth = 0;
  let spent = false;
  let doing = '';
  /** The furthest the clock has been, behind which a sync makes the tape's calls again. */
  let front = Number.NEGATIVE_INFINITY;
  let sought = false;
  let reduced = false;
  // A read inside a call between frames, or where a sync asks `reduce` before it moves, comes before
  // the frame that shows what changed since the last one. A follower starts, a retarget lands, a
  // stateful patch steps, and a fade at rest ends by the subjects read so far, so a program with any of
  // these is not read there.
  let between = false;
  let meets = false;
  const parts: Part[] = Array.from({ length: p.parts }, (_, id) => ({ id }));
  let nextId = p.parts;
  let m: Mix<Part, Pose>;

  const on = (kind: Kind, subject?: Part): void => {
    if (depth > 0) return;
    calls[kind]++;
    total++;
    // A call the tape makes again is lost where it throws (pinned in test/callbacks.test.ts).
    const replaying = doing === 'sync' && sought && m.now <= front;
    const t = meddle.throws;
    if (t !== undefined && !spent && !replaying && t.kind === kind && calls[kind] >= t.nth) {
      spent = true;
      throw new Boom(`${kind} ${t.nth}`);
    }
    const q = meddle.peeks;
    if (q === undefined || (meets && (between || kind === 'reduce'))) return;
    if (q.kinds !== undefined && !q.kinds.has(kind)) return;
    if (q.only !== undefined && !q.only.has(total)) return;
    const r = rng(q.seed * 31 + total * 101);
    r.f();
    if (!r.p(0.25)) return;
    const other = parts[r.i(parts.length)] as Part;
    // A subject read inside its own `target` or `stagger` is met twice (pinned in test/callbacks.test.ts).
    if ((kind === 'target' || kind === 'stagger') && other === subject) return;
    const back = m.now - 60;
    const own = kind === 'target' || kind === 'stagger' ? other : (subject ?? other);
    const reads: [string, () => unknown][] = [
      [`probes ${own.id}`, () => m.probe(own)],
      [`probes ${other.id}`, () => m.probe(other)],
      [`projects ${other.id} now`, () => m.project(m.now).probe(other)],
      [`pulls ${other.id}`, () => m.pull([other], { a: new Float64Array(1) } as never)],
      [`projects ${other.id} at ${back}`, () => m.project(back).probe(other)],
    ];
    const [what, read] = reads[r.i(p.options.history ? 5 : 4)] as (typeof reads)[number];
    peeked.set(total, `${kind} of ${subject?.id} ${what} in ${doing}`);
    depth++;
    try {
      read();
    } catch {
      // Its answer is ignored, a refusal among them.
    } finally {
      depth--;
    }
  };
  const ease =
    (k = 1.5): Easing =>
    (u) => {
      on('ease');
      return u ** k;
    };

  const opts: MixOptions = {
    lanes,
    reduce: () => {
      on('reduce');
      return reduced;
    },
    ...(p.options.history ? { history: { ms: 3000, every: 100, tape } } : {}),
  };
  m = mix<Part, Pose>(K(), opts);
  const placed = new Map(parts.map((s) => [s, m.place(s)]));

  const handles: (Handle<Part> | undefined)[] = [];
  const owners: (OwnerHandle<Part> | undefined)[] = [];
  const tells: { set(v: number): void }[] = [];
  const errs: string[] = [];

  /** Makes a host call, and once more where its callback threw. */
  const call = <R>(what: string, fn: () => R): R | undefined => {
    doing = what;
    for (;;)
      try {
        return fn();
      } catch (e) {
        if (e instanceof Boom) {
          caught = what;
          continue;
        }
        errs.push(`${what}: ${String(e).slice(0, 90)}`);
        return undefined;
      }
  };

  const make = (d: PatchDesc): Patch<Part, Pose, unknown> => {
    if (d.kind === 'fn') {
      const k = d.k;
      return patch<Part, Pose>(
        d.dur,
        (ph, s) => {
          on('patch', s);
          return d.wide
            ? { a: Math.sin(ph * k + s.id), p: [ph, s.id * 0.1] }
            : { b: 1 + 0.3 * Math.sin(ph * k + s.id), c: 1 + ph };
        },
        { writes: d.wide ? ['a', 'p'] : ['b', 'c'] },
      ) as Patch<Part, Pose, unknown>;
    }
    if (d.kind === 'step') {
      meets = true;
      return patch<Part, Pose, { x: number }>(
        0,
        (_ph, s, setting) => {
          on('patch', s);
          return { a: (setting.state.x * d.k) / 1000 };
        },
        {
          writes: ['a'],
          state: () => ({ x: 0 }),
          step: (state, dt) => {
            // Whole ms, summed exactly: the same however the frames a read adds or skips split them.
            state.x = Math.min(1000, state.x + dt);
          },
        },
      ) as Patch<Part, Pose, unknown>;
    }
    if (d.kind === 'keys') {
      const [a0, a1, b0, b1, p0, p1] = d.v as [number, number, number, number, number, number];
      return keys<Part, Pose>(
        d.dur,
        [
          {
            at: 0,
            delta: { a: a0, b: b0, p: [p0, 0], ...(d.pick && { k: 1 }) },
          },
          {
            at: 1,
            delta: { a: a1, b: b1, p: [p1, 1], ...(d.pick && { k: 2 }) },
            ...(d.ease && { ease: ease(2) }),
          },
        ],
        d.ease ? { ease: ease() } : {},
      ) as Patch<Part, Pose, unknown>;
    }
    const from = (s: Part) => {
      on('from', s);
      return d.from + s.id * 0.1;
    };
    const made =
      d.kind === 'tween'
        ? tween<Part, Pose>(d.ch, { from, to: d.to, ms: 200, ease: ease() })
        : d.kind === 'spring'
          ? spring<Part, Pose>(d.ch, { from, to: d.to })
          : glide<Part, Pose>(d.ch, { from, velocity: d.to });
    return made as Patch<Part, Pose, unknown>;
  };

  const cue = (c: CueOp): void => {
    const at = handles.length;
    handles.push(undefined);
    const spec: VoiceSpec<Part, Pose> = {
      patch: make(c.patch),
      name: `v${at}`,
    };
    if (c.subjects) spec.subjects = c.subjects.map((i) => parts[i] as Part);
    if (c.target !== undefined)
      spec.target = (s) => {
        on('target', s);
        return s.id % 2 === c.target;
      };
    const stagger = c.stagger;
    if (stagger !== undefined)
      spec.stagger = (s) => {
        on('stagger', s);
        return (s.id % 4) * stagger;
      };
    const w = c.weight;
    if (typeof w === 'number') spec.weight = w;
    else if (w !== undefined) {
      let level = w.k / 4;
      const read: Signal<Part> = (s) => {
        on('weight', s);
        return level * (s.id % 2 === 0 ? 1 : 0.5);
      };
      if (w.kind === 'plain') spec.weight = read;
      else if (w.kind === 'slew') {
        spec.weight = slew(read, { riseMs: 300, fallMs: 300, from: 0 });
        meets = true;
      } else {
        const told = input<Part>(read);
        tells.push({
          set: (v) => {
            level = v;
            told.touch();
          },
        });
        spec.weight = told;
        if (w.kind === 'within') {
          spec.weight = (s, setting) => {
            const v = read(s, setting);
            return s.id % 3 === 0 ? 0 : v;
          };
          const finder: Finder = {
            find: (found) => {
              on('finder');
              // The signal is 0 for the rest.
              let n = 0;
              for (const [s, i] of placed) if (s.id % 3 !== 0) found[n++] = i;
              return n;
            },
          };
          spec.within = finder;
        }
      }
    }
    if (c.fade)
      spec.fade = {
        in: c.fade.in,
        out: c.fade.out,
        ...(c.fade.ease && { ease: ease(1.2) }),
      };
    if (c.loop !== undefined) spec.loop = c.loop;
    if (c.rate !== undefined) spec.rate = c.rate;
    if (c.start !== undefined) spec.start = c.start;
    if (c.freeze !== undefined) spec.freeze = c.freeze;
    if (c.role !== undefined) spec.role = c.role;
    if (c.after !== undefined) spec.anchor = { start: { after: `v${c.after}` } };
    if (c.remap) spec.remap = { window: [0, 150], curve: ease(1.3), length: 250 };
    if (c.current) {
      spec.from = 'current';
    }
    if (c.owner !== undefined) {
      const o = owners[c.owner];
      if (o !== undefined) spec.owner = o;
    }
    handles[at] = call(`cue v${at}`, () => m.cue(spec));
  };

  const act = (o: Op): void => {
    if (o.op === 'cue') {
      cue(o);
      return;
    }
    if (o.op === 'blend') {
      const at = handles.length;
      handles.push(undefined, undefined);
      const members = o.patches.map((d, i) => ({
        patch: make(d),
        name: `v${at + i}`,
      }));
      const by: Signal<Part> = (s) => {
        on('weight', s);
        return (o.k / 4) * (s.id % 2 === 0 ? 1 : 0.5);
      };
      const made = call('blend', () => m.blend(members, by));
      if (made !== undefined) [handles[at], handles[at + 1]] = made;
      return;
    }
    if (o.op === 'own') {
      const at = owners.length;
      owners.push(undefined);
      owners[at] = o.span
        ? call('span', () =>
            m.span({
              rate: o.rate,
              weight: o.weight,
              order: 'queue',
              ...(o.duration !== undefined && { duration: o.duration }),
              fit: (_span, kids, plan) => {
                on('fit');
                return { ...plan, rate: kids.map(() => 1.25) };
              },
            }),
          )
        : call('owns', () => m.owns({ rate: o.rate, weight: o.weight }));
      return;
    }
    const part = parts[o.part] as Part;
    const h = handles.length === 0 ? undefined : handles[o.at % handles.length];
    const pick = <T>(a: readonly T[]): T => a[Math.floor(o.x * a.length)] as T;
    const stood = m.now;
    call(o.op, () => {
      switch (o.op) {
        case 'fade':
          h?.fade({ over: pick([0, 100, 250]) });
          break;
        case 'fadeSub':
          h?.fade({ subject: part, over: pick([0, 100]) });
          break;
        case 'rest':
          meets = true;
          h?.fade({ at: 'rest', deadline: 400 });
          break;
        case 'rise':
          h?.rise({ over: pick([0, 100]) });
          break;
        case 'weight':
          if (h) h.weight = pick([0, 0.25, 0.5, 1]);
          break;
        case 'rate':
          if (h) h.rate = pick([0, 0.5, 1, 2, -1]);
          break;
        case 'ramp':
          h?.ramp(pick([0, 0.5, 2, -1]), 100);
          break;
        case 'seek':
          h?.seek(Math.round(o.x * 500));
          break;
        case 'to':
          meets = true;
          h?.to(part, o.x * 3);
          break;
        case 'push':
          meets = true;
          h?.push(part, o.x * 4 - 2);
          break;
        case 'touch':
          m.touch();
          break;
        case 'told':
          if (tells.length > 0) tells[o.at % tells.length]?.set(pick([0, 0.25, 0.5, 1]));
          break;
        case 'mute':
          if (o.y < 0.3) m.mute({ over: pick([0, 100]) });
          break;
        case 'drop': {
          m.drop(part);
          parts[o.part] = { id: nextId++ };
          break;
        }
        case 'owner': {
          const w = owners.length === 0 ? undefined : owners[o.at % owners.length];
          if (w === undefined) break;
          if (o.y < 0.35) w.rate = pick([0, 0.5, 2, -1]);
          else if (o.y < 0.6) w.seek(Math.round(o.x * 500));
          else if (o.y < 0.8) w.weight = pick([0, 0.5, 1]);
          else w.fade({ over: 100 });
          break;
        }
        case 'mrate':
          m.rate = pick([0.5, 1, 2]);
          break;
        case 'mseek': {
          sought = true;
          m.seek(stood - pick([30, 120, 300]));
          break;
        }
      }
    });
    if (o.op === 'drop') {
      placed.delete(part);
      const fresh = parts[o.part] as Part;
      placed.set(fresh, call('place', () => m.place(fresh)) ?? 0);
    }
  };

  p.frames.forEach((fr, f) => {
    reduced = fr.reduced;
    between = true;
    fr.ops.forEach((o, j) => {
      if (drop.has(`${f}.${j}`)) {
        // A cue left out keeps its place, so every later op names the voice it did.
        if (o.op === 'cue') handles.push(undefined);
        if (o.op === 'blend') handles.push(undefined, undefined);
        if (o.op === 'own') owners.push(undefined);
        return;
      }
      act(o);
    });
    between = false;
    call('sync', () => m.sync(fr.t));
    if (m.now > front) sought = false;
    front = Math.max(front, m.now);
    for (const i of fr.order) {
      if (drop.has(`${f}p${i}`)) continue;
      const part = parts[i] as Part;
      const pose = call('probe', () => m.probe(part));
      out.push(`f${f} p${i} ${pose === undefined ? '-' : snap(pose)}`);
      out.push(`f${f} p${i} rest ${call('atRest', () => m.atRest(part))}`);
      if (p.options.history) {
        const back = call('project', () => m.project(m.now - 60).probe(part));
        out.push(`f${f} p${i} back ${back === undefined ? '-' : snap(back)}`);
      }
    }
    if (drop.has(`${f}x`)) return;
    const last = parts[fr.order[0] ?? 0] as Part;
    const now = call('project', () => m.project(m.now).probe(last));
    out.push(`f${f} now ${now === undefined ? '-' : snap(now)}`);
    if (fr.pull) {
      const n = parts.length;
      const cols = {
        a: new Float64Array(n),
        b: new Float64Array(n),
        c: new Float64Array(n),
        p: new Float64Array(2 * n),
        h: new Float64Array(n),
        k: new Float64Array(n),
      };
      call('pull', () => m.pull(parts, cols));
      out.push(
        `f${f} pull ${Object.values(cols)
          .map((c) => Array.from(c).join(','))
          .join(' ')}`,
      );
    }
    const ws = handles.map((h) =>
      h === undefined ? '-' : `${h.state}:${parts.map((s) => h.weightOf(s)).join(',')}`,
    );
    out.push(`f${f} w ${ws.join('|')}`);
    const marks = call('marks', () => m.marks(fr.t - 200, fr.t + 2000));
    out.push(`f${f} marks ${marks?.map((k) => `${k.name}.${k.mark}@${k.timestamp}`).join(' ')}`);
    if (fr.inert) out.push(`f${f} inert ${call('inert', () => m.inert)}`);
  });
  out.push(`errs ${JSON.stringify(errs)}`);
  m.close();
  return { out, calls, caught, peeked };
}

export interface Differs {
  line: number;
  plain: string;
  meddled: string;
  caught: string | undefined;
}

/** The first reading `meddle` changes; undefined where none. */
export function differs(
  p: Program,
  lanes: boolean,
  meddle: Meddle,
  drop: Dropped = new Set(),
  plain = play(p, lanes, {}, drop),
): Differs | undefined {
  const b = play(p, lanes, meddle, drop);
  for (let line = 0; line < Math.max(plain.out.length, b.out.length); line++)
    if (plain.out[line] !== b.out[line])
      return {
        line,
        plain: plain.out[line] ?? '(end)',
        meddled: b.out[line] ?? '(end)',
        caught: b.caught,
      };
  return undefined;
}

/** The throws program `p` is tried with: for each kind it calls, one call chosen by its seed. */
export function throwsFor(p: Program, plain: Run): NonNullable<Meddle['throws']>[] {
  const r = rng(p.seed * 613 + 7);
  return KINDS.flatMap((kind) => {
    const n = plain.calls[kind];
    const nth = 1 + r.i(Math.max(1, n));
    return n === 0 ? [] : [{ kind, nth }];
  });
}

/**
 * What a shrink may leave out. A run that peeks keeps every probe: a subject the host reads nowhere
 * else is one a peek really meets first.
 */
const itemsOf = (p: Program, peeks: boolean): string[] =>
  p.frames.flatMap((fr, f) => [
    ...fr.ops.map((_, j) => `${f}.${j}`),
    ...(peeks ? [] : fr.order.map((i) => `${f}p${i}`)),
    `${f}x`,
  ]);

/** What is left of a program, one line a frame. */
export function describe(p: Program, drop: Dropped): string {
  return p.frames
    .map((fr, f) => {
      const ops = fr.ops.filter((_, j) => !drop.has(`${f}.${j}`)).map((o) => JSON.stringify(o));
      const probes = fr.order.filter((i) => !drop.has(`${f}p${i}`));
      const end = drop.has(`${f}x`) ? '' : ` end${fr.pull ? ' pull' : ''}`;
      return `f${f} t=${fr.t}${fr.reduced ? ' reduced' : ''} ${ops.join(' ; ')} probe ${probes}${end}`;
    })
    .join('\n');
}

/**
 * Cuts program `seed` down to the ops and probes `meddle` still changes a reading of. A throw is
 * tried at every call of its kind, since cutting an op renumbers them; peeks are cut down to the
 * fewest calls that still show it. From a scratch script:
 * `console.log(shrink(program(42), true, { throws: { kind: 'ease', nth: 3 } }))`.
 */
export function shrink(p: Program, lanes: boolean, meddle: Meddle): string {
  const drop = new Set<string>();
  const find = (): { by: Meddle; d: Differs } | undefined => {
    const plain = play(p, lanes, {}, drop);
    const t = meddle.throws;
    if (t === undefined) {
      // Cutting an op renumbers the calls, so the choice of peeks moves: several are tried.
      for (let s = 0; s < 12; s++) {
        const q = meddle.peeks as NonNullable<Meddle['peeks']>;
        const by = { peeks: { ...q, seed: q.seed + s } };
        const d = differs(p, lanes, by, drop, plain);
        if (d !== undefined) return { by, d };
      }
      return undefined;
    }
    for (let nth = 1; nth <= plain.calls[t.kind]; nth++) {
      const by = { throws: { kind: t.kind, nth } };
      const d = differs(p, lanes, by, drop, plain);
      if (d !== undefined) return { by, d };
    }
    return undefined;
  };
  let found = find();
  if (found === undefined) return `seed ${p.seed}: nothing differs`;
  for (let pass = 0; pass < 3; pass++)
    for (const it of itemsOf(p, meddle.peeks !== undefined)) {
      if (drop.has(it)) continue;
      drop.add(it);
      const got = find();
      if (got === undefined) drop.delete(it);
      else found = got;
    }
  const q = found.by.peeks;
  if (q !== undefined) {
    let only = new Set(play(p, lanes, found.by, drop).peeked.keys());
    for (const c of [...only]) {
      const fewer = new Set([...only].filter((x) => x !== c));
      const by = { peeks: { ...q, only: fewer } };
      const d = differs(p, lanes, by, drop);
      if (d === undefined) continue;
      only = fewer;
      found = { by, d };
    }
    found.by = { peeks: { ...q, only } };
  }
  const by = found.by.throws
    ? `${found.by.throws.kind} call ${found.by.throws.nth} throws, caught from ${found.d.caught}`
    : [...play(p, lanes, found.by, drop).peeked]
        .map(([n, what]) => `call ${n}: ${what}`)
        .join('\n');
  return `${describe(p, drop)}\n${by}\nplain:   ${found.d.plain}\nmeddled: ${found.d.meddled}`;
}
