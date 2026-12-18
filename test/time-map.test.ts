import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Mix, mix, type Patch, sum } from '../src/index.js';

interface Pose {
  x: number;
}

/** A patch whose pose is the mix time it has been stepped through. */
const stepped = (duration: number): Patch<number, Pose, { n: number }> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  state: () => ({ n: 0 }),
  step: (s, dt) => {
    s.n += dt;
  },
  at: (_u, _s, { state }) => ({ x: state.n }),
});

const history = { history: { ms: 1e5, tape: createHistory } };

/** Syncs every 10 ms from where the mix is, up to `to`, and reads the pose at each. */
function play(m: Mix<number, Pose>, to: number): number[] {
  const out: number[] = [];
  for (let t = m.now + 10; t <= to; t += 10) {
    m.sync(t);
    out.push(+m.probe(0).x.toFixed(4));
  }
  return out;
}

const markOf = (m: Mix<number, Pose>, id: number, mark: string) =>
  m.marks(0, 5000).find((k) => k.voice === id && k.mark === mark)?.timestamp;

describe('when a clock reads a time', () => {
  it('steps a child its owner stopped at its very end until the owner moves on', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(100), owner, loop: false, freeze: 'both' });
    play(m, 100);
    owner.rate = 0;
    expect(play(m, 200).at(-1)).toBe(200);
    owner.rate = 1;
    expect(play(m, 300).at(-1)).toBe(200);
    expect(markOf(m, h.id, 'coast')).toBe(200);
  });

  it('meets the far edge of an owner’s plateau first, running back', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const curve = (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2);
    const owner = m.owns({ rate: -1, seek: 400, remap: { window: [0, 400], length: 400, curve } });
    // Starts at the plateau's 100, which the owner's clock, running back, first reads at 300.
    const h = m.cue({ patch: stepped(0), owner, start: 100, freeze: 'before' });
    // It reads 100 until its clock leaves the near edge, at 100, and the child steps until then.
    expect(play(m, 350).at(-1)).toBe(300);
    expect(markOf(m, h.id, 'start')).toBe(100);
  });

  it('steps a child to an end its owner’s seek jumped, and no further', () => {
    for (const state of ['keep', 'rebuild'] as const) {
      const m = mix<number, Pose>({ x: sum() }, history);
      m.sync(0);
      const owner = m.owns({});
      m.cue({ patch: stepped(100), owner, loop: false, freeze: 'both' });
      play(m, 50);
      owner.seek(500, { state });
      expect(play(m, 100).at(-1)).toBe(state === 'keep' ? 50 : 100);
    }
  });

  it('gives no end to a clock that stops short of it', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const h = m.cue({ patch: stepped(100), loop: false, freeze: 'both' });
    play(m, 50);
    h.rate = 0;
    expect(play(m, 200).at(-1)).toBe(200);
    expect(markOf(m, h.id, 'coast')).toBeUndefined();
  });

  it('dates a start from before its clock was last set', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const h = m.cue({ patch: stepped(1000), start: 50, loop: false });
    play(m, 200);
    h.rate = 2;
    play(m, 250);
    expect(markOf(m, h.id, 'start')).toBe(50);
  });

  // It answers 125, as if the owner had always run at 2: docs/TODO.md.
  it.fails('dates a start from before its owner’s clock was last set', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(1000), owner, start: 50, loop: false });
    play(m, 200);
    owner.rate = 2;
    play(m, 250);
    expect(markOf(m, h.id, 'start')).toBe(50);
  });
});
