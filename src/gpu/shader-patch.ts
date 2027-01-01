import type { VoiceSetting } from '../engine/voice/setting.js';
import type { Patch, Setting } from '../types.js';
import { IDENT } from './kernel.js';
import type { Packed, Runner } from './runner.js';
import { authored } from './wgsl/authored.js';
import { withoutComments } from './wgsl/source.js';

/**
 * A WGSL scalar type a subject field or a patch parameter can have.
 *
 * @category gpu
 */
export type Scalar = 'f32';

/** `P`, and a `V` for each table name in `T`; the no-parameter default `P` drops out beside tables. */
type WithTables<P, T extends string, V> = [T] extends [never]
  ? P
  : (string extends keyof P ? unknown : P) & { [K in T]: V };

/** The samples seen by `at`, which may be rounded or use the unbound zero defaults. */
type ShaderInputs<P, T extends string> = Readonly<
  WithTables<
    string extends keyof P ? P : { [K in keyof P]: number },
    T,
    (x: number, y: number) => number
  >
>;

/** A shader sample can read timing and host inputs. */
type ShaderSetting = Omit<Setting<void, unknown>, 'send' | 'keep' | 'state'>;

/**
 * What `shaderPatch` takes.
 *
 * @category gpu
 */
export interface ShaderSpec<I, O, P extends Record<string, number>, T extends string = never> {
  /**
   * WGSL statements setting fields of `out`, one per channel in `writes`, from `phase`, `pass_index`
   * (an `i32`), `subject` (the fields named in `fields`), `params` (those named in `params`), and `lag`, this
   * subject's stagger in ms, the same before, while and after it plays (0 where the voice does not stagger).
   */
  wgsl: string;
  /**
   * WGSL declarations the body uses, included once however many patches share them. Read
   * parameters and tables in the body and pass their values to helpers. The body reserves
   * `subject`, `params`, and `out` for these bindings.
   */
  helpers?: string;
  /** The subject's numbers the shader reads. The host hands them over in `subjects`. */
  fields?: Record<string, Scalar>;
  /** Per-voice values the shader reads, bound with `with`. */
  params?: { [K in keyof P]: Scalar };
  /**
   * Per-voice tables the shader reads, their contents bound with `with` as `width * height` numbers,
   * row-major (row `y` starts at `y * width`). WGSL reads one as `table_<name>(x, y)` and `at` as
   * `params.<name>(x, y)`; both convert their coordinates to f32, floor them, and give 0 outside `[0, width)` by
   * `[0, height)`. Only the contents are per-voice: re-giving them through `with` does not
   * recompile the kernel.
   */
  tables?: { [K in T]: { width: number; height: number } } & ([T] extends [never]
    ? Record<string, never>
    : unknown);
  /**
   * The same math in JS, with the bound values and the subject's stagger in ms.
   * Put events and retained state in a separate plain patch.
   */
  at(
    phase: number,
    subject: I,
    setting: ShaderSetting,
    params: ShaderInputs<P, T>,
    lag: number,
  ): Partial<O>;
  writes: readonly (keyof O & string)[];
}

/** What every patch `with` makes from one `shaderPatch` shares. */
export interface Shader {
  readonly wgsl: string;
  readonly helpers: string;
  readonly fields: readonly string[];
  readonly params: readonly string[];
  readonly tables: readonly { name: string; width: number; height: number }[];
  readonly writes: readonly string[];
}

/** A shader patch's GPU half: its shader, the runner the kernel runs it by, and its parameter values in `shader.params` order. */
export interface GpuDescriptor {
  readonly shader: Shader;
  readonly runner: Runner;
  readonly values: readonly number[];
  /** Each declared table's contents, in `shader.tables` order, placed after `values`. */
  readonly tables: readonly Float32Array[];
}

/**
 * A patch carrying WGSL beside its JS `at`. `with` gives a patch with those parameter values that
 * shares the same shader.
 *
 * @category gpu
 */
export interface ShaderPatch<I, O, P extends Record<string, number>, T extends string = never>
  extends Patch<I, O> {
  with(values: WithTables<P, T, ArrayLike<number>>): ShaderPatch<I, O, P, T>;
}

const descriptors = new WeakMap<object, GpuDescriptor>();

/** The patch's GPU half, or undefined for a patch `shaderPatch` did not make. */
export function gpuDescriptor(patch: object): GpuDescriptor | undefined {
  return descriptors.get(patch);
}

/** A shader patch's runner and parameter values; undefined for a patch `shaderPatch` did not make. */
export function shaderPack(patch: object): Packed | undefined {
  const d = descriptors.get(patch);
  if (d === undefined) return undefined;
  const values = new Float32Array(d.values.length + d.tables.reduce((n, t) => n + t.length, 0));
  values.set(d.values);
  let at = d.values.length;
  for (const t of d.tables) {
    values.set(t, at);
    at += t.length;
  }
  return { runner: d.runner, values };
}

let made = 0;

function check(kind: string, names: readonly string[]): void {
  for (const n of names)
    if (!IDENT.test(n) || n.startsWith('__'))
      throw new Error(`blits: ${kind} name ${JSON.stringify(n)} is not a WGSL identifier`);
}

/**
 * A patch written twice: as WGSL, which the `gpu` engine runs on the GPU, and as a JS `at`, which
 * every other path runs. The two must compute the same thing; in development the `gpu` engine
 * compares a sample of subjects from each and warns where they disagree. On any other engine it
 * is a plain patch.
 *
 * Both halves give every channel in `writes` a value for every subject: WGSL has no way to give
 * none, so both paths must supply the same value. Outside a role, a missed subject can take a
 * color's zero coverage or a numeric rule's rest. Within a role that value still participates in
 * the weighted average. Use subject reach or zero member weight if the member should be absent.
 *
 * @category gpu
 */
export function shaderPatch<
  I,
  O,
  P extends Record<string, number> = Record<string, never>,
  T extends string = never,
>(duration: number, spec: ShaderSpec<I, O, P, T>): ShaderPatch<I, O, P, T> {
  const at = spec.at.bind(spec);
  const fields = Object.keys(spec.fields ?? {});
  const params = Object.keys(spec.params ?? {});
  check('field', fields);
  check('parameter', params);
  const writes = [...new Set(spec.writes)];
  check('channel', writes);
  const declared = Object.entries<{ width: number; height: number }>(spec.tables ?? {});
  check(
    'table',
    declared.map(([n]) => n),
  );
  for (const [n] of declared)
    if (params.includes(n)) throw new Error(`blits: the name ${n} is both a parameter and a table`);
  let end = params.length;
  const placed = declared.map(([name, { width, height }]) => {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
      throw new Error(`blits: the table ${name} needs a whole width and height of at least 1`);
    const t = { name, width, height, at: end };
    end += width * height;
    return t;
  });
  const shader: Shader = {
    wgsl: spec.wgsl,
    helpers: spec.helpers ?? '',
    fields,
    params,
    tables: declared.map(([name, { width, height }]) => ({ name, width, height })),
    writes,
  };
  const source = withoutComments(shader.wgsl);
  const written = authored(source, withoutComments(shader.helpers), params, placed, fields, writes);
  const runner: Runner = {
    key: `shader:${made++}`,
    helpers: written.lookup,
    authored: written,
    wgsl: source,
    writes,
    fields,
  };
  const make = (values: readonly number[], contents: Float32Array[]): ShaderPatch<I, O, P, T> => {
    const lookups = Object.fromEntries(
      placed.map((t, k) => [
        t.name,
        (x: number, y: number) => {
          const cx = Math.floor(Math.fround(x));
          const cy = Math.floor(Math.fround(y));
          if (!(cx >= 0 && cx < t.width && cy >= 0 && cy < t.height)) return 0;
          return contents[k]?.[cy * t.width + cx] ?? 0;
        },
      ]),
    );
    const scalars = Object.fromEntries(params.map((name, k) => [name, values[k]]));
    const readonlyParam = (_target: object, name: PropertyKey): never => {
      throw new Error(`blits: shaderPatch at() cannot change the bound parameter ${String(name)}`);
    };
    const args = new Proxy(
      { ...scalars, ...lookups },
      {
        get(values, name) {
          if (typeof name === 'string' && !Object.hasOwn(values, name))
            throw new Error(
              `blits: shaderPatch at() reads ${name}, which is not declared in params or tables`,
            );
          return Reflect.get(values, name);
        },
        set: readonlyParam,
        defineProperty: readonlyParam,
        deleteProperty: readonlyParam,
      },
    ) as ShaderInputs<P, T>;
    const patch: ShaderPatch<I, O, P, T> = {
      form: 'fn',
      duration,
      writes,
      at: (phase, subject, setting) =>
        at(
          phase,
          subject,
          setting as ShaderSetting,
          args,
          (setting as Partial<VoiceSetting<I, O>> | undefined)?.lag ?? 0,
        ),
      with(given) {
        const next = given as P & Record<string, number | ArrayLike<number> | undefined>;
        const values = params.map((name) => {
          const value = next[name];
          if (typeof value !== 'number')
            throw new Error(`blits: with() needs a number for the parameter ${name}`);
          return Math.fround(value);
        });
        const bound = placed.map((t) => {
          const v = next[t.name] as ArrayLike<number> | undefined;
          if (v === undefined || v.length !== t.width * t.height)
            throw new Error(
              `blits: with() needs ${t.width} × ${t.height} numbers for the table ${t.name}`,
            );
          return Float32Array.from(v);
        });
        return make(values, bound);
      },
    };
    descriptors.set(patch, {
      shader,
      runner,
      values,
      tables: contents,
    });
    return patch;
  };
  return make(
    params.map(() => 0),
    placed.map((t) => new Float32Array(t.width * t.height)),
  );
}
