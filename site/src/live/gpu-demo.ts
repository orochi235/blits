import type { GpuDevice } from '@msb235/blits/gpu';
import { type Demo, demo } from './demo';
import { failDemo } from './failure';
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
    let losses = 0;
    const mount = () => {
      let mounted = true;
      let ready = false;
      let stopDraw = () => {};
      let unwatch = () => {};
      const stopScope = demo((scope) => {
        scope.stops(() => {
          mounted = false;
          stopDraw();
        });
        setup(scope, (start) => {
          if (!mounted || ready) return;
          ready = true;
          void (losses < 2 ? gpuDevice() : Promise.resolve(null)).then((device) => {
            if (!mounted) return;
            if (device !== null)
              unwatch = onDeviceLost(device, () => {
                losses++;
                stop();
                mount();
              });
            stopDraw = demo(
              (d) => start(device, d),
              (stage, error, phase) => {
                // Clean up the controls as well. The device watcher can still try a fresh mount.
                stopScope();
                return failDemo(stage, error, phase);
              },
            )(root);
          });
        });
      })(root);
      stop = () => {
        unwatch();
        stopDraw();
        stopScope();
      };
    };
    mount();
    return () => stop();
  };
}
