// @vitest-environment happy-dom
import type { Entry } from '@stress/scenario';
import { expect, it, vi } from 'vitest';

const { heard } = vi.hoisted(() => ({ heard: [] as string[] }));

vi.mock('@msb235/blits-panel', () => ({
  mount() {
    heard.push('mount');
  },
}));

vi.mock('@stress/registry', () => {
  const heatmap: Entry = {
    size: 5,
    frames: 4,
    blurb: 'heatmap',
    make: ({ seed, size }) => {
      heard.push(`start ${seed}/${size}`);
      return {
        name: 'heatmap',
        width: 0,
        frameMs: 10,
        step(frame) {
          heard.push(`frame ${frame}`);
          void Promise.resolve().then(() => heard.push(`done ${frame}`));
        },
        read() {},
        draw() {},
        stats: () => ({}),
        check: () => [],
        close() {},
      };
    },
  };
  return {
    scenarios: { heatmap, kiosk: { ...heatmap, size: 72 } },
    defaultFrames: (entry: Entry) => entry.frames,
    sizeFault: () => null,
    playable: Number.isSafeInteger,
  };
});

it.each([false, true])('runs catch-up and restarts with panel=%s', async (panel) => {
  vi.resetModules();
  heard.length = 0;
  window.history.replaceState(null, '', panel ? '/?panel' : '/');
  document.body.innerHTML = `
    <select id="pick"></select>
    <input id="seed" type="number" value="7" required />
    <input id="size" type="number" />
    <canvas id="stage"></canvas>
    <output id="readout"></output>
    <p id="blurb"></p>
    <button id="restart"></button>
  `;
  const ctx = { setTransform() {}, clearRect() {} } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  let next: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  const paint = async (now: number) => {
    const callback = next;
    if (!callback) throw new Error('no browser frame scheduled');
    next = undefined;
    await callback(now);
  };
  try {
    await import('@stress/main');
    await paint(0);
    const seed = document.querySelector<HTMLInputElement>('#seed');
    const size = document.querySelector<HTMLInputElement>('#size');
    const pick = document.querySelector<HTMLSelectElement>('#pick');
    if (!seed || !size || !pick) throw new Error('stress controls missing');
    seed.value = '';
    pick.value = 'kiosk';
    pick.dispatchEvent(new Event('change'));
    expect(pick.value).toBe('heatmap');
    expect(size.value).toBe('5');
    await paint(30);
    expect(heard).toEqual([
      ...(panel ? ['mount'] : []),
      'start 7/5',
      'frame 0',
      'done 0',
      'frame 1',
      'done 1',
      'frame 2',
      'done 2',
      'frame 3',
      'done 3',
    ]);
    await paint(35);
    expect(heard.at(-1)).toBe('done 3');
    await paint(40);
    expect(heard.slice(-3)).toEqual(['start 7/5', 'frame 0', 'done 0']);
    await paint(65);
    await paint(95);
    expect(heard.slice(-7)).toEqual([
      'frame 3',
      'done 3',
      'start 7/5',
      'frame 0',
      'done 0',
      'frame 1',
      'done 1',
    ]);

    const restart = document.querySelector<HTMLButtonElement>('#restart');
    if (!restart) throw new Error('restart control missing');
    const press = (value: string) => {
      seed.value = value;
      restart.dispatchEvent(new PointerEvent('pointerdown', { button: 0 }));
      seed.dispatchEvent(new Event('change'));
      window.dispatchEvent(new PointerEvent('pointerup', { button: 0 }));
    };
    const since = heard.length;
    press('8');
    restart.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(heard.slice(since)).toEqual(['start 8/5']);
    press('9');
    expect(heard.slice(since)).toEqual(['start 8/5', 'start 9/5']);
    restart.dispatchEvent(new MouseEvent('click', { detail: 0 }));
    expect(heard.slice(since)).toEqual(['start 8/5', 'start 9/5', 'start 9/5']);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  }
});
