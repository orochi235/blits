import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { endReached, lastRunBack, mixTime, nextReach, originOf } from '../src/engine/time/map.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { mixerOf } from '../src/gpu/engine.js';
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

type Clocked = Voice<number, Pose>;

const childOf = (m: Mix<number, Pose>) =>
  mixerOf(m).cued.find((v) => v.holding === null) as unknown as Clocked;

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

  it('keeps the coast of a child its owner moved on from its end once the child turns back', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(100), owner, loop: false, freeze: 'both' });
    play(m, 100);
    owner.rate = 0;
    play(m, 200);
    owner.rate = 1;
    play(m, 250);
    h.rate = -1;
    play(m, 320);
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

  describe.each([
    ['its owner', 0],
    ['an owner two above', 2],
  ])('steps a child held at its edge by a plateau of %s until its clock moves on', (_, between) => {
    const curve = (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2);
    const remap = { window: [0, 400], length: 400, curve } as const;
    const all = [[50, 200, 350], [50, 350], Array.from({ length: 35 }, (_, i) => 10 * (i + 1))];
    for (const back of [false, true])
      it.each(all.map((at) => [at.length, at] as const))(
        `run ${back ? 'back' : 'on'}, probed %i times`,
        (_, probes) => {
          const m = mix<number, Pose>({ x: sum() }, history);
          m.sync(0);
          let owner = m.owns(back ? { rate: -1, seek: 400, remap } : { remap });
          for (let i = 0; i < between; i++) owner = m.owns({ owner, start: 0, seek: 0 });
          m.cue(
            back
              ? { patch: stepped(0), owner, start: 100, freeze: 'before' }
              : { patch: stepped(100), owner, start: 0, loop: false, freeze: 'after' },
          );
          const read = (from: number) =>
            probes.map((t) => {
              m.sync(from + t);
              return +m.probe(0).x.toFixed(4);
            });
          const live = read(0);
          expect(live.at(-1)).toBe(300);
          // A seek back into the plateau, then on past it.
          m.seek(200);
          m.sync(500);
          expect(+m.probe(0).x.toFixed(4)).toBe(300);
        },
      );
  });

  it.each([
    ['with none above it', [400], 200],
    ['under one more', [500, 0], 100],
    ['under two more', [500, 500, 400], 200],
  ] as const)(
    'meets the edge of a plateau its clock runs onto, itself turned back, %s',
    (_, seeks, at) => {
      const m = mix<number, Pose>({ x: sum() }, history);
      m.sync(0);
      // Every other owner runs back over what it is on, so the one holding the child runs back or on by turns.
      const curve = (u: number) => (u < 0.25 ? u / 2 : u < 0.5 ? 0.125 : (7 * u - 3) / 4);
      const [last, ...above] = [...seeks].reverse();
      let owner: ReturnType<typeof m.owns> | undefined;
      for (const seek of above.reverse())
        owner = m.owns({ rate: -1, seek, ...(owner && { owner }) });
      owner = m.owns({
        rate: -1,
        seek: last as number,
        remap: { window: [0, 400], length: 400, curve },
        ...(owner && { owner }),
      });
      m.cue({ patch: stepped(1000), owner, start: 0, loop: false });
      expect(nextReach(childOf(m), 50)).toBe(at);
    },
  );

  it('steps a child to an end its owner’s seek jumped, and no further', () => {
    for (const state of ['keep', 'rebuild'] as const) {
      const m = mix<number, Pose>({ x: sum() }, history);
      m.sync(0);
      const owner = m.owns({});
      m.cue({ patch: stepped(100), owner, loop: false, freeze: 'both' });
      play(m, 50);
      owner.seek(500, { state });
      // Kept, it got to its end at the seek; rebuilt, where a clock at 500 would have read it.
      expect(endReached(childOf(m), 100, 50)).toBe(state === 'keep' ? 50 : -350);
      expect(play(m, 100).at(-1)).toBe(state === 'keep' ? 50 : 100);
    }
  });

  it('answers Infinity for an end it never got to', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const h = m.cue({ patch: stepped(100), loop: false, freeze: 'both' });
    play(m, 50);
    h.rate = 0;
    expect(play(m, 200).at(-1)).toBe(200);
    expect(markOf(m, h.id, 'coast')).toBeUndefined();
    expect(nextReach(childOf(m), 100)).toBe(Number.POSITIVE_INFINITY);
    expect(endReached(childOf(m), 100, 200)).toBe(Number.POSITIVE_INFINITY);
  });

  it('runs a clock back past where it was last set', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    m.cue({ patch: stepped(1000), owner, loop: false });
    play(m, 200);
    owner.rate = 2;
    // At rate 2 it reads 50 by 75 ms before the 200 it was set at; really it read 50 at 50.
    expect(mixTime(childOf(m).owner as Clocked, 50)).toBe(125);
    expect(nextReach(childOf(m), 50)).toBe(125);
    expect(originOf(childOf(m), 50, true)).toBe(50);
  });

  it('dates a start from the first of the times two clocks running back carried it there', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const outer = m.owns({});
    const inner = m.owns({ owner: outer, rate: -1, seek: 400 });
    m.cue({ patch: stepped(1000), owner: inner, rate: -1, seek: 400, start: 0, loop: false });
    play(m, 100);
    outer.rate = -1;
    play(m, 180);
    outer.rate = 1;
    play(m, 250);
    // It read 50 at 50, running back at 150, and again at 210.
    expect(originOf(childOf(m), 50, true)).toBe(50);
  });

  it('meets a time again where its owner’s ramp turns it back, though nothing remaps or marks it', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    m.cue({ patch: stepped(1000), owner, loop: false });
    play(m, 100);
    owner.ramp(-1, 100);
    // It peaks at 125 at 150, is back at 100 by 200, and at 50 by 250, not at 50 as a ramp it never ran on.
    expect(nextReach(childOf(m), 50)).toBeCloseTo(250, 9);
  });

  it('never reads a time below where a ramp from rest starts, though its owner is behind it', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(1000), owner, start: 200, seek: 400, rate: 0, loop: false });
    play(m, 50);
    h.ramp(1, 100);
    expect(nextReach(childOf(m), 100)).toBe(Number.POSITIVE_INFINITY);
    expect(nextReach(childOf(m), 450)).toBeGreaterThan(200);
  });

  for (const sought of ['itself', 'through an owner between'])
    it(`puts a coast ahead again once a child past its end is sought back, ${sought}`, () => {
      const m = mix<number, Pose>({ x: sum() }, history);
      m.sync(0);
      const top = m.owns({});
      const mid = m.owns({ owner: top });
      const h = m.cue({ patch: stepped(100), owner: mid, loop: false, freeze: 'after' });
      play(m, 150);
      expect(markOf(m, h.id, 'coast')).toBe(100);
      if (sought === 'itself') h.seek(50);
      else mid.seek(50);
      m.sync(160);
      // As a voice with no owner, or one whose topmost owner was sought, has it.
      expect(markOf(m, h.id, 'coast')).toBe(200);
    });

  // Sought to 300, its owner takes it back short of 50, and its own seek starts it over from there; to
  // 140, it leaves it past 50.
  it.each([
    [140, { back: 180, on: 250, seek: 150 }, [50, 110]],
    [300, { back: 350, on: 420, seek: 200 }, [110, 110]],
  ])(
    'keeps the date a child’s seek gave a time once a ramp turns the child short of that seek, its owner at %i',
    (to, times, kept) => {
      const m = mix<number, Pose>({ x: sum() }, history);
      m.sync(0);
      const owner = m.owns({});
      const h = m.cue({ patch: stepped(1000), owner, loop: false });
      play(m, 100);
      h.ramp(-1, 40);
      play(m, 110);
      owner.seek(to, { state: 'keep' });
      h.seek(400, { state: 'keep' });
      const dates = () => [50, 130].map((e) => originOf(childOf(m), e, true));
      // The seek took it past 130.
      expect(dates()).toEqual(kept);
      play(m, 120);
      owner.rate = -1;
      // Its owner takes it back before the seek, where the ramp's turn lists the seek ahead again.
      play(m, times.back);
      expect(dates()).toEqual(kept);
      owner.rate = 1;
      play(m, times.on);
      expect(dates()).toEqual(kept);
      m.seek(times.seek);
      expect(dates()).toEqual(kept);
    },
  );

  it('meets a time where its owner runs back over a seek, its rate written at that seek', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(1000), owner, loop: false });
    play(m, 100);
    h.seek(20, { state: 'keep' });
    h.rate = 0.5;
    play(m, 150);
    owner.rate = -1;
    play(m, 210);
    // Its owner reads 100 again at 200, and takes it from 20 back to the 100 it read before the seek.
    expect(childOf(m).elapsedAt(210)).toBe(90);
    expect(endReached(childOf(m), 50, 210)).toBe(200);
  });

  it('meets a time where an owner two above it leaves a step it was sought on', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const curve = (u: number) => Math.floor(u * 4) / 4;
    const top = m.owns({ remap: { window: [0, 400], length: 400, curve } });
    const mid = m.owns({ owner: top });
    const h = m.cue({ patch: stepped(1000), owner: mid, loop: false });
    play(m, 150);
    h.seek(250, { state: 'keep' });
    play(m, 180);
    top.rate = -1;
    play(m, 270);
    // Held at 250 until the top clock runs back off the step's start, at 260.
    expect(lastRunBack(childOf(m), 150, 180, 270)).toBeCloseTo(260, 6);
  });

  it('dates a seek made while its owner stood still from the seek, not from when the owner moves on', () => {
    const m = mix<number, Pose>({ x: sum() }, history);
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ patch: stepped(1000), owner, loop: false });
    play(m, 100);
    owner.rate = 0;
    play(m, 130);
    h.seek(400, { state: 'keep' });
    play(m, 200);
    owner.rate = 1;
    play(m, 210);
    expect(endReached(childOf(m), 250, 210)).toBe(130);
  });

  it('dates a start from before its owner’s clock was last set', () => {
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
