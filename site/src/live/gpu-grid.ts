import { type GpuChannel, type GpuDevice, type GpuSide, OVER_WGSL } from '@msb235/blits/gpu';

// The site's per-pixel demos draw a grid of cells, one subject a pixel, from a mix the gpu engine
// folds. Without WebGPU they keep their own CPU drawing; with it, every frame goes through the
// shader here, from the GPU's buffers or, for a channel the GPU is not folding this frame, from
// values the demo probed on the CPU and the grid uploads in the same layout.

interface Navigator {
  gpu?: {
    requestAdapter(): Promise<{ requestDevice(): Promise<GpuDevice> } | null>;
    getPreferredCanvasFormat(): string;
  };
}
const nav = () => navigator as unknown as Navigator;

let shared: Promise<GpuDevice | null> | undefined;

/**
 * The page's WebGPU device, or null where there is none. `?engine=cpu` asks for none, so a demo
 * can be compared with its CPU drawing.
 */
export function gpuDevice(): Promise<GpuDevice | null> {
  if (new URLSearchParams(location.search).get('engine') === 'cpu') return Promise.resolve(null);
  if (shared !== undefined) return shared;
  const p = (async () => {
    try {
      const adapter = await nav().gpu?.requestAdapter();
      return adapter ? await adapter.requestDevice() : null;
    } catch {
      return null;
    }
  })();
  shared = p;
  const release = () => {
    if (shared === p) shared = undefined;
  };
  void p.then((device) => {
    if (device === null) release();
    else void device.lost.then(release);
  });
  return p;
}

/** One channel the grid reads: its name, and how many numbers a cell's value takes. */
export interface GridChannel<I = unknown> {
  name: string;
  axes: number;
  /** The mix's GPU side to read it from, where it is not the grid's own `side`. */
  side?: GpuSide<I>;
  /** The name the body reads it by. Defaults to `name`, with non-WGSL characters set to underscores. */
  as?: string;
  /** Fills it on the CPU, where it is not the grid's own `cpu`. */
  cpu?: Fill;
}

/** Fills each wanted channel's values for every cell on the CPU, `axes` a cell, in one pass. */
export type Fill = (wants: readonly { name: string; out: Float32Array }[]) => void;

export interface GridSpec<I> {
  canvas: HTMLCanvasElement;
  cols: number;
  rows: number;
  device: GpuDevice;
  side: GpuSide<I>;
  channels: readonly GridChannel<I>[];
  /** Each cell's base color as 0xrrggbb, in cell order. */
  bases: ArrayLike<number>;
  /**
   * WGSL setting `shown` (linear sRGB) for cell `i` from `under` (its base, linear sRGB).
   * `c_<name>(i, a)` reads axis `a` of a channel's value and `c4_<name>(i)` its first four, 0 past
   * the cell's last.
   */
  body: GridBody;
  /** Fills channels' values for every cell, probed on the CPU. */
  cpu: Fill;
  fail(error: Error): void;
}

type StackLay = (alias: string, color: string) => string;
export type GridBody = string | ((lay: StackLay) => string);

export interface Grid {
  /** Draws this frame. */
  draw(): void;
  destroy(): void;
}

type Buf = ReturnType<GpuDevice['createBuffer']>;
interface Raw {
  pushErrorScope(filter: 'validation' | 'out-of-memory' | 'internal'): void;
  popErrorScope(): Promise<{ message: string } | null>;
  createRenderPipeline(desc: unknown): unknown;
  createBindGroupLayout(desc: unknown): unknown;
  createPipelineLayout(desc: unknown): unknown;
  createBindGroup(desc: unknown): unknown;
  createCommandEncoder(): {
    beginRenderPass(desc: unknown): {
      setPipeline(p: unknown): void;
      setBindGroup(i: number, g: unknown): void;
      draw(n: number): void;
      end(): void;
    };
    finish(): unknown;
  };
}

const gridAlias = (name: string): string => name.replace(/[^a-zA-Z0-9_]/g, '_');

/** A grid drawn by WebGPU into `canvas`, a pixel a cell; size the canvas with CSS. */
export function gpuGrid<I>(spec: GridSpec<I>): Grid {
  const { canvas, cols, rows, device, side, channels } = spec;
  const aliases = channels.map((c) => gridAlias(c.as ?? c.name));
  if (new Set(aliases).size !== aliases.length)
    throw new Error(
      'gpuGrid: channel aliases must be distinct; give colliding channels an explicit as',
    );
  const body =
    typeof spec.body === 'function'
      ? spec.body((alias, color) => layStack(alias, color, aliases))
      : spec.body;
  const n = cols * rows;
  const raw = device as unknown as Raw;
  const ctx = canvas.getContext('webgpu') as unknown as {
    configure(c: unknown): void;
    unconfigure(): void;
    getCurrentTexture(): { createView(): unknown };
  } | null;
  if (ctx === null) throw new Error('the browser could not provide a WebGPU canvas context.');
  const format = nav().gpu?.getPreferredCanvasFormat() ?? 'bgra8unorm';
  const buffers: Buf[] = [];
  let configured = false;
  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    if (configured) ctx.unconfigure();
    for (const buffer of buffers) buffer.destroy();
  };
  const buffer = (size: number, usage: number) => {
    const allocated = device.createBuffer({ size, usage });
    buffers.push(allocated);
    return allocated;
  };
  let reported = false;
  const fail = (error: Error) => {
    if (destroyed || reported) return;
    reported = true;
    spec.fail(error);
  };
  let scopes = 0;
  try {
    for (const filter of ['validation', 'out-of-memory', 'internal'] as const) {
      raw.pushErrorScope(filter);
      scopes++;
    }
    ctx.configure({ device, format, alphaMode: 'opaque' });
    configured = true;
    canvas.width = cols;
    canvas.height = rows;

    const bases = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const c = spec.bases[i] ?? 0;
      bases.set([(c >> 16) / 255, ((c >> 8) & 0xff) / 255, (c & 0xff) / 255, 0], i * 4);
    }
    const baseBuf = buffer(bases.byteLength, 0x80 | 0x08);
    device.queue.writeBuffer(baseBuf, 0, bases);
    const fallbacks = channels.map((c) => ({
      data: new Float32Array(n * c.axes),
      buf: buffer(n * c.axes * 4, 0x80 | 0x08),
    }));

    const decls = aliases
      .map(
        (alias, k) => `@group(0) @binding(${2 + k}) var<storage, read> ch_${k}: array<f32>;
fn c_${alias}(i: u32, a: u32) -> f32 { if (a >= grid.at[${k}].y) { return 0.0; } return ch_${k}[grid.at[${k}].x + i * grid.at[${k}].y + a]; }
fn c4_${alias}(i: u32) -> vec4f { return vec4f(c_${alias}(i, 0u), c_${alias}(i, 1u), c_${alias}(i, 2u), c_${alias}(i, 3u)); }`,
      )
      .join('\n');
    const code = `${OVER_WGSL}
struct Grid { size: vec4u, at: array<vec4u, ${Math.max(1, channels.length)}> }
@group(0) @binding(0) var<uniform> grid: Grid;
@group(0) @binding(1) var<storage, read> bases: array<vec4f>;
${decls}
@vertex fn vs(@builtin(vertex_index) v: u32) -> @builtin(position) vec4f {
  let p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[v], 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let i = u32(pos.y) * grid.size.x + u32(pos.x);
  let under = blits_decode(bases[i].xyz);
  var shown = under;
  ${body}
  return vec4f(blits_encode(shown), 1.0);
}`;
    // The meta uniform: the grid's width, then each channel's offset and stride in f32s.
    const metaData = new Uint32Array(4 + 4 * Math.max(1, channels.length));
    metaData[0] = cols;
    const meta = buffer(metaData.byteLength, 0x40 | 0x08);
    const module = device.createShaderModule({ code, label: 'gpu grid' });
    // An explicit layout: 'auto' would drop the binding of a channel the body never reads.
    const FRAGMENT = 2;
    const layout = raw.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: FRAGMENT, buffer: { type: 'uniform' } },
        ...[0, ...channels.map((_, k) => k + 1)].map((k) => ({
          binding: 1 + k,
          visibility: FRAGMENT,
          buffer: { type: 'read-only-storage' },
        })),
      ],
    });
    const pipeline = raw.createRenderPipeline({
      layout: raw.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module, entryPoint: 'vs' },
      fragment: { module, entryPoint: 'fs', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
    return {
      draw() {
        if (destroyed) return;
        // Channels the GPU gives back are filled per fill, so each cell is probed once a fill.
        const off = new Map<Fill, { name: string; out: Float32Array }[]>();
        const sources: Buf[] = channels.map((c, k) => {
          const on: GpuChannel | null = (c.side ?? side).channel(c.name);
          const f = fallbacks[k] as { data: Float32Array; buf: Buf };
          if (on !== null) {
            metaData[4 + 4 * k] = on.offset / 4;
            metaData[5 + 4 * k] = on.stride / 4;
            return on.buffer;
          }
          const fill = c.cpu ?? spec.cpu;
          off.set(fill, [...(off.get(fill) ?? []), { name: c.name, out: f.data }]);
          metaData[4 + 4 * k] = 0;
          metaData[5 + 4 * k] = c.axes;
          return f.buf;
        });
        for (const [fill, wants] of off) fill(wants);
        fallbacks.forEach((f, k) => {
          if (sources[k] === f.buf) device.queue.writeBuffer(f.buf, 0, f.data);
        });
        device.queue.writeBuffer(meta, 0, metaData);
        const group = raw.createBindGroup({
          layout,
          entries: [meta, baseBuf, ...sources].map((buffer, binding) => ({
            binding,
            resource: { buffer },
          })),
        });
        const enc = raw.createCommandEncoder();
        const pass = enc.beginRenderPass({
          colorAttachments: [
            {
              view: ctx.getCurrentTexture().createView(),
              loadOp: 'clear',
              storeOp: 'store',
              clearValue: [0, 0, 0, 1],
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.draw(3);
        pass.end();
        device.queue.submit([enc.finish()]);
      },
      destroy,
    };
  } catch (error) {
    destroy();
    throw error;
  } finally {
    while (scopes-- > 0) {
      void raw.popErrorScope().then(
        (error) => {
          if (error) fail(new Error(`gpuGrid: ${error.message}`));
        },
        (error: unknown) => fail(error instanceof Error ? error : new Error(String(error))),
      );
    }
  }
}

/**
 * A grid's `cpu`: probes every cell on the CPU once and copies each wanted channel's values out,
 * `axes` a cell, for a frame the GPU is not folding those channels.
 */
export function probed<I>(
  m: { probe(subject: I, out?: object): object },
  cells: readonly I[],
  /** What a cell no voice wrote reads, for a channel with no rest such as `last`. */
  missing = 0,
): Fill {
  const pose: Record<string, unknown> = {};
  return (wants) => {
    const axes = wants.map((w) => w.out.length / cells.length);
    cells.forEach((c, i) => {
      const got = m.probe(c, pose) as Record<string, unknown>;
      wants.forEach(({ name, out }, k) => {
        const v = got[name];
        const n = axes[k] as number;
        for (let a = 0; a < n; a++) {
          const value =
            typeof v === 'number' ? (a === 0 ? v : undefined) : (v as number[] | undefined)?.[a];
          out[i * n + a] = value ?? missing;
        }
      });
    });
  };
}

/** The locals `layStack`'s WGSL declares, which the color it lays over cannot be named. */
const STACK_LOCALS = ['grid_n', 'grid_t', 'grid_k', 'grid_at'];

/**
 * Lays cell `i`'s stack over the WGSL color variable `v`. The channel takes its shader name,
 * `as` when declared or `name` otherwise. The color stays unrounded, as `layHex` keeps
 * it between poses, so a body can lay the next channel over it; the canvas rounds the last one.
 */
function layStack(alias: string, v: string, declared: readonly string[]): string {
  if (STACK_LOCALS.includes(v))
    throw new Error(`layStack: the color cannot be named ${v}, a name its own WGSL declares`);
  const shader = gridAlias(alias);
  if (!declared.includes(shader)) throw new Error(`layStack: no grid channel has alias ${alias}`);
  return `{
    let grid_n = u32(c_${shader}(i, 1u));
    let grid_t = c_${shader}(i, 0u);
    for (var grid_k = 0u; grid_k < grid_n; grid_k++) {
      let grid_at = 2u + 4u * grid_k;
      ${v} = blits_lay(grid_t, ${v}, vec4f(c_${shader}(i, grid_at), c_${shader}(i, grid_at + 1u), c_${shader}(i, grid_at + 2u), c_${shader}(i, grid_at + 3u)));
    }
    ${v} = blits_clip(${v});
  }`;
}
