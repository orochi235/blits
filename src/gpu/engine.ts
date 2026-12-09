import { Lanes } from '../engine/lanes/lanes.js';
import { Mixer, made } from '../engine/mix/mixer.js';
import type { Engine, Kit, Mix, MixOptions } from '../types.js';
import { GpuSide } from './side.js';
import type { GpuDevice } from './webgpu.js';

const sides = new WeakMap<object, GpuSide<unknown>>();

/** The mixer behind a mix: the mix object is one. Throws for a mix no stock engine made. */
export function mixerOf<I, O, H>(m: Mix<I, O, H>): Mixer<I, O> {
  if (!(m instanceof Mixer)) throw new Error('blits: this mix was not made by a stock engine');
  return m as unknown as Mixer<I, O>;
}

/**
 * What `gpu` takes.
 *
 * @category gpu
 */
export interface GpuOptions {
  /**
   * The device to fold on. Request it from an available adapter:
   *
   * ```ts
   * const adapter = await navigator.gpu.requestAdapter();
   * if (adapter === null) throw new Error('WebGPU adapter unavailable');
   * const device = await adapter.requestDevice();
   * ```
   */
  device: GpuDevice;
}

/**
 * An engine that folds `keys`, `wave`, `tween`, `spring`, `glide` and shader patch voices on the
 * GPU, into buffers a host draws from, and runs everything else as the stock `mixer` does. Each
 * frame, `gpuOf(m).channel(name)` gives the buffer for a channel the GPU folded, and
 * `gpuOf(m).read(name)` its values in JS, normally from the previous frame. The first successful
 * read can wait for the current fold when no previous fold is available. `probe`, `pull`,
 * `project`, and `seek` run on the CPU, through each shader patch's `at`.
 *
 * @category gpu
 */
export function gpu(opts: GpuOptions): Engine {
  return {
    name: 'gpu',
    runs: new Set<'fn' | 'keys' | 'motion'>(['fn', 'keys', 'motion']),
    create<I, O, H = unknown>(kit: Kit<O>, mixOpts: MixOptions<H, I>): Mix<I, O, H> {
      return made<I, O, H>(kit, mixOpts, Lanes, (m) => {
        const side = new GpuSide<I>(m as never, opts.device);
        sides.set(m, side as GpuSide<unknown>);
        const close = m.close.bind(m);
        let closed = false;
        m.close = () => {
          close();
          if (closed) return;
          closed = true;
          side.close();
        };
      });
    },
  };
}

/**
 * The GPU half of a mix the `gpu` engine made. The same side is available after close,
 * when its reads return null. Throws for any other mix.
 *
 * @category gpu
 */
export function gpuOf<I, O, H>(m: Mix<I, O, H>): GpuSide<I> {
  const side = sides.get(m);
  if (side === undefined) throw new Error('blits: gpuOf takes a mix the gpu engine made');
  return side as GpuSide<I>;
}
