// @vitest-environment happy-dom
import type { StageSpec } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { Stage } from '@pg/blits/stages/Stage';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('selects the pressed pose on release and tracks a stationary pointer through layout changes', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const canvasProto = HTMLCanvasElement.prototype;
  let width = 240;
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(canvasProto, 'getContext').mockReturnValue(null);
  vi.spyOn(canvasProto, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, width, 100),
  );
  const columns = Player.columnsFor(4);
  columns.scale.fill(1);
  columns.opacity.fill(1);
  const places = Float64Array.of(0, 0, 0, 0, 2, 0, 3, 0);
  const onPick = vi.fn();
  const onPoint = vi.fn(() => {
    columns.opacity[1] = 0;
  });
  const stage: StageSpec = { kind: 'dots', cols: 2, rows: 1 };
  const render = (spec: StageSpec) =>
    act(() =>
      root.render(
        createElement(Stage, {
          stage: spec,
          subjects: subjectsOf(spec),
          columns,
          places,
          frame: 0,
          picked: 0,
          onPick,
          onPoint,
        }),
      ),
    );
  try {
    render(stage);
    expect(onPoint).not.toHaveBeenCalled();
    const canvas = host.querySelector('canvas');
    if (!canvas) throw new Error('no stage');
    const pointer = (type: string, x = 39) =>
      act(() =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            isPrimary: true,
            pointerId: 1,
            clientX: x,
            clientY: 50,
          }),
        ),
      );
    pointer('pointerdown');
    pointer('pointercancel');
    pointer('pointerup');
    expect(onPick).not.toHaveBeenCalled();

    columns.opacity[1] = 1;
    pointer('pointerdown');
    expect(onPick).not.toHaveBeenCalled();
    pointer('pointerup');
    expect(onPick).toHaveBeenCalledWith(1);

    pointer('pointermove', 120);
    expect(onPoint).toHaveBeenLastCalledWith(0.5, 0);
    width = 400;
    act(resize);
    expect(onPoint).toHaveBeenLastCalledWith(0.25, 0);
    render({ kind: 'dots', cols: 3, rows: 1 });
    expect(onPoint).toHaveBeenLastCalledWith(0.5, 0);

    const right = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    act(() => canvas.dispatchEvent(right));
    expect(right.defaultPrevented).toBe(true);
    expect(onPick).toHaveBeenLastCalledWith(1);
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    act(() => canvas.dispatchEvent(space));
    expect(space.defaultPrevented).toBe(false);
  } finally {
    act(() => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
