import type { GpuDevice } from '@msb235/blits/gpu';
import { type Demo, demo } from './demo';
import { gpuDevice } from './gpu-grid';

type Start = (device: GpuDevice | null, d: Demo) => void;
const watchers = new WeakMap<GpuDevice, Set<() => void>>();

function onDeviceLost(device: GpuDevice, restart: () => void): () => void {
  let callbacks = watchers.get(device);
  if (callbacks === undefined) {
    const current = new Set<() => void>();
    callbacks = current;
    watchers.set(device, current);
    void device.lost.then(() => {
      watchers.delete(device);
      for (const fn of current) fn();
      current.clear();
    });
  }
  callbacks.add(restart);
  return () => callbacks.delete(restart);
}

/** Mounts the controls while the device loads. Loss rebuilds the demo with fresh canvases. */
export function gpuDemo(setup: (d: Demo, ready: (start: Start) => void) => void) {
  return (root: HTMLElement) => {
    let stop = () => {};
    const mount = () => {
      stop = demo((scope) => {
        setup(scope, (start) => {
          let mounted = true;
          scope.stops(() => {
            mounted = false;
          });
          void gpuDevice().then((device) => {
            if (!mounted) return;
            if (device !== null)
              scope.stops(
                onDeviceLost(device, () => {
                  stop();
                  mount();
                }),
              );
            const stopDraw = demo((d) => start(device, d))(root);
            if (mounted) scope.stops(stopDraw);
            else stopDraw();
          });
        });
      })(root);
    };
    mount();
    return () => stop();
  };
}
