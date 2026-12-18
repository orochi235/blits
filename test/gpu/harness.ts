import type { GpuBuffer, GpuDevice } from '../../src/gpu/webgpu.js';

type Test = {
  name: string;
  fn: (device: GpuDevice) => Promise<void>;
  /** Why only a real GPU runs it. */
  browser?: string;
};
/** Every test registered, for the page here and for `gpu-soft.test.ts` in Node. */
export const tests: Test[] = [];
const say = (e: object) => console.log(`__gpu__ ${JSON.stringify(e)}`);

/** Registers a test; it runs with the page's one device. */
export function test(name: string, fn: Test['fn'], only: Pick<Test, 'browser'> = {}): void {
  tests.push({ name, fn, ...only });
}

/** Throws where `got` is not within f32 tolerance of `want`. */
export function close(got: number, want: number, what: string, absolute = 1e-5): void {
  if (!(Math.abs(got - want) <= absolute + 1e-4 * Math.abs(want)))
    throw new Error(`${what}: GPU ${got}, CPU ${want}`);
}

const f32 = new Float32Array(1);
const bits = new Uint32Array(f32.buffer);

const NORMAL = 2 ** -126;

/**
 * The f32 one step from `t` (`step` negative for down), as the GPU might have rounded it. The GPU
 * may flush subnormals, so the steps either side of 0 are the least normals and a subnormal is 0.
 */
export function nudge(t: number, step: number): number {
  f32[0] = Math.fround(t);
  if (f32[0] === 0) return step > 0 ? NORMAL : -NORMAL;
  const b = bits[0] as number;
  bits[0] = (f32[0] as number) > 0 === step > 0 ? b + 1 : b - 1;
  return Math.abs(f32[0] as number) < NORMAL ? 0 : (f32[0] as number);
}

/**
 * Like `close`, but a branchy case (a `steps` jump) also passes where the CPU, evaluated at `t`
 * moved one f32 step either way, would have given `got`.
 */
export function closeNear(
  got: number,
  cpuAt: (t: number) => number,
  t: number,
  what: string,
  absolute?: number,
): void {
  const tries = [t, nudge(t, -1), nudge(t, 1)];
  for (const at of tries) {
    try {
      close(got, cpuAt(at), what, absolute);
      return;
    } catch {}
  }
  throw new Error(`${what}: GPU ${got}, CPU ${cpuAt(t)} at ${t} (and one f32 step either way)`);
}

/**
 * Like `closeNear` for several outputs of one input: they pass where one reading of the CPU, at `t`
 * or one f32 step either way, gives all of them. `match` throws where `got` and the CPU's differ.
 */
export function closeNearAll(
  got: readonly number[],
  cpuAt: (t: number) => readonly number[],
  t: number,
  what: string,
  match = (g: readonly number[], want: readonly number[]) => {
    for (const [k, x] of g.entries()) close(x, want[k] as number, `${what} [${k}]`);
  },
): void {
  for (const at of [nudge(t, -1), nudge(t, 1)])
    try {
      match(got, cpuAt(at));
      return;
    } catch {}
  match(got, cpuAt(t));
}

export async function runAll(): Promise<void> {
  type Adapter = {
    info?: { vendor?: string; architecture?: string };
    requestDevice(): Promise<unknown>;
  };
  const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<Adapter | null> } }).gpu;
  const adapter = await gpu?.requestAdapter();
  if (!adapter) {
    say({ kind: 'result', i: 1, n: 1, ok: false, name: 'WebGPU adapter', error: 'none' });
    say({ kind: 'done' });
    return;
  }
  say({ kind: 'adapter', info: `${adapter.info?.vendor} ${adapter.info?.architecture}` });
  const device = (await adapter.requestDevice()) as GpuDevice;
  for (const [k, t] of tests.entries()) {
    try {
      await t.fn(device);
      say({ kind: 'result', i: k + 1, n: tests.length, ok: true, name: t.name });
    } catch (e) {
      say({
        kind: 'result',
        i: k + 1,
        n: tests.length,
        ok: false,
        name: t.name,
        error: String((e as Error)?.stack ?? e),
      });
    }
  }
  say({ kind: 'done' });
}

/** Reads `bytes` of a GPU buffer from `offset` back into floats. */
export async function readBack(
  device: GpuDevice,
  buffer: GpuBuffer,
  offset: number,
  bytes: number,
): Promise<Float32Array> {
  const read = device.createBuffer({ size: bytes, usage: 0x0001 | 0x0008 });
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(buffer, offset, read, 0, bytes);
  device.queue.submit([enc.finish()]);
  await read.mapAsync(1);
  const out = new Float32Array(read.getMappedRange().slice(0));
  read.unmap();
  read.destroy();
  return out;
}

interface Rows {
  /** WGSL for one row: its numbers are from `ins[b]`, and it writes its answers from `outs[o]`. */
  call: string;
  /** How many f32s a row answers. */
  out: number;
  /** WGSL the call uses. */
  lib: string;
  /** What `lib` reads as `values`. */
  values?: ArrayLike<number>;
  /** The name `call` and `lib` read the rows by, `ins` unless given. */
  name?: string;
}

/** Runs `call` once for each `width` words of `ins`, all on one dispatch. */
export async function dispatchRows(
  device: GpuDevice,
  {
    ins,
    width,
    out,
    call,
    lib,
    values = [],
    name = 'ins',
  }: Rows & { ins: ArrayBuffer; width: number },
): Promise<Float32Array> {
  const total = ins.byteLength / 4 / width;
  const code = `${
    /* wgsl */ `
@group(0) @binding(0) var<storage, read> values: array<f32>;
@group(0) @binding(1) var<storage, read> ${name}: array<f32>;
@group(0) @binding(2) var<storage, read_write> outs: array<f32>;
`
  }${lib}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= ${total}u) { return; }
  let b = i * ${width}u;
  let o = i * ${out}u;
  _ = values[0];
  ${call}
}`;
  const mk = (bytes: number, usage: number) => device.createBuffer({ size: bytes, usage });
  const numbers = Float32Array.from(values);
  const a = mk(Math.max(numbers.byteLength, 16), 0x80 | 0x08);
  const b = mk(ins.byteLength, 0x80 | 0x08);
  const c = mk(total * out * 4, 0x80 | 0x04);
  device.queue.writeBuffer(a, 0, numbers);
  device.queue.writeBuffer(b, 0, new Uint8Array(ins));
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [a, b, c].map((buffer, binding) => ({ binding, resource: { buffer } })),
  });
  const enc = device.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, group);
  pass.dispatchWorkgroups(Math.ceil(total / 64));
  pass.end();
  device.queue.submit([enc.finish()]);
  const got = await readBack(device, c, 0, total * out * 4);
  for (const buffer of [a, b, c]) buffer.destroy();
  return got;
}

/** `dispatchRows` for rows given as numbers of one width. */
export async function rows(
  device: GpuDevice,
  { inputs, ...how }: Rows & { inputs: readonly (readonly number[])[] },
): Promise<Float32Array> {
  const width = (inputs[0] as readonly number[]).length;
  return dispatchRows(device, { ...how, width, ins: Float32Array.from(inputs.flat()).buffer });
}
