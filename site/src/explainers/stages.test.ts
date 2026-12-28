import type { ReactElement } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ExplainerProps } from './kit/Explainer';
import type { Ink } from './kit/ink';
import { Player } from './kit/player';
import type { Frame, Scene } from './kit/scene';
import Mix from './Mix';
import Role from './Role';
import Voice from './Voice';

const SIZE = { w: 800, h: 528 };
const INK = {
  ink: 'ink',
  soft: 'soft',
  rule: 'rule',
  light: 'light',
  voice: (v: string) => v,
} as unknown as Ink;

type Props = ExplainerProps<unknown, object, Record<string, unknown>>;
const propsOf = (page: () => unknown) => (page() as ReactElement<Props>).props;

/** A path that keeps its points, for a test with no canvas. */
class Path {
  readonly points: [number, number][] = [];
  moveTo(x: number, y: number) {
    this.points.push([x, y]);
  }
  lineTo(x: number, y: number) {
    this.points.push([x, y]);
  }
}
beforeEach(() => vi.stubGlobal('Path2D', Path));
afterEach(() => vi.unstubAllGlobals());

type Call = { name: string; args: unknown[] };

/** What `page` draws for `frame`: each call it makes on the canvas, in order. */
function drawn(page: () => unknown, frame: Frame<unknown, object>, config: object): Call[] {
  const calls: Call[] = [];
  const kept: Record<string, unknown> = {};
  const ctx = new Proxy(kept, {
    get: (_, name: string) => {
      if (name in kept) return kept[name];
      return (...args: unknown[]) => {
        calls.push({ name, args });
        return name === 'getTransform' ? { a: 1, b: 0 } : { width: 0 };
      };
    },
  });
  propsOf(page).draw(
    ctx as unknown as CanvasRenderingContext2D,
    frame,
    SIZE,
    INK,
    config as Record<string, unknown>,
  );
  return calls;
}

/** Plays `page` to `at` and hands `look` the player, the frame and the scene's kit. */
function played(
  page: () => unknown,
  edit: object,
  at: number,
  look: (
    frame: Frame<unknown, object>,
    half: Frame<unknown, object>,
    config: object,
    p: Player<unknown, object, object>,
  ) => void,
): void {
  const props = propsOf(page);
  const config = { ...props.schema?.defaults(), ...edit };
  const scene = props.scene(config) as Scene<unknown, object, object>;
  const p = new Player(scene, config, { name: 'stage', duration: props.duration as number });
  try {
    const frame = p.at(at);
    const half = p.settled(frame, 0.5);
    p.atPlayedGain(() => look(frame, half, config, p));
  } finally {
    p.close();
  }
}

/** The centers of Role's two plot markers, the comparison's and then the selected handover's. */
const markers = (calls: Call[]) =>
  calls
    .filter(({ name, args }) => name === 'arc' && (args[2] === 4.5 || args[2] === 6))
    .map(({ args }) => args.slice(0, 2) as [number, number]);

it("keeps Role's markers on its curves while the stage settles", () => {
  played(Role, {}, 3000, (frame, half, config) => {
    expect(half.poses).not.toEqual(frame.poses);
    const at = markers(drawn(Role, frame, config));
    expect(at).toHaveLength(2);
    expect(markers(drawn(Role, half, config))).toEqual(at);
  });
});

it("keeps Voice's traces as recorded while the stage settles", () => {
  played(Voice, {}, 3000, (frame, half, config) => {
    const lines = (f: Frame<unknown, object>) =>
      drawn(Voice, f, config).flatMap(({ args }) =>
        args[0] instanceof Path ? [args[0].points] : [],
      );
    expect(lines(frame).length).toBeGreaterThan(0);
    expect(lines(half)).toEqual(lines(frame));
  });
});

it("places Role's comparison marker by its own handover's weight", () => {
  played(Role, {}, 3000, (_frame, _half, config, p) => {
    const [comparison, selected] = markers(drawn(Role, p.at(3100), config));
    const b = p.at(3000).handles[1];
    if (b) b.weight = 0;
    const [still, moved] = markers(drawn(Role, p.at(3100), config));
    expect(still).toEqual(comparison);
    expect(moved?.[0]).toBeLessThan(selected?.[0] as number);
  });
});

it.each([0, 0.06, 1])("keeps Role's curve labels inside the plot at gain %s", (gain) => {
  for (const channel of ['mul', 'max', 'sum'])
    for (const role of [true, false])
      played(Role, { gain, channel, role }, 3000, (frame, _half, config) => {
        const calls = drawn(Role, frame, config);
        const texts = ['in one role', 'without the role', 'the same either way'];
        const labels = calls.filter((c) => c.name === 'fillText' && texts.includes(`${c.args[0]}`));
        expect(labels.length).toBeGreaterThan(0);
        for (const { args } of labels) expect(args[2]).toBeLessThan(SIZE.h - 36);
      });
});

it('shows a Ripple pip only while it reaches a lamp, including after a seek back', () => {
  played(Mix, {}, 0, (first, _half, config, player) => {
    const col = (SIZE.w - 32) / 12;
    const pip = 16 + col / 2 + Math.min(7, col / 5);
    const reach = (frame: Frame<unknown, object>) =>
      drawn(Mix, frame, config).filter(({ name, args }) => name === 'arc' && args[0] === pip);
    expect(reach(first)).toHaveLength(0);
    expect(reach(player.seek(1800).frame)).toHaveLength(1);
    expect(reach(player.seek(4400).frame)).toHaveLength(0);
    expect(reach(player.seek(7000).frame)).toHaveLength(0);
    expect(reach(player.seek(1800).frame)).toHaveLength(1);
  });
});
