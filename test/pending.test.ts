import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { keys } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
}
const a = { id: 'a' };

// x runs 0 to 300 over 300 ms, so it reads its own voice time.
const ramp = keys<Part, Pose>(
  300,
  [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 300 } },
  ],
  { ease: 'linear' },
);
const hold = keys<Part, Pose>(200, [{ at: 0, delta: { gain: 0.5 } }]);

describe.each([true, false])('a pending voice, lanes %s', (lanes) => {
  it('sought before its start begins there, on time', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, loop: false });
    m.sync(100);
    h.seek(150);
    m.sync(484);
    expect(m.probe(a).x).toBe(0);
    expect(h.state).toBe('pending');
    m.sync(500);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(600);
    expect(m.probe(a).x).toBeCloseTo(250, 9);
    m.sync(660);
    expect(m.probe(a).x).toBe(0);
    expect(h.state).toBe('done');
  });

  it('keeps its seek when the mix’s rate moves its pinned start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 400, loop: false });
    h.seek(150);
    // A start is on the host's clock, so at half speed it comes at mix time 200.
    m.rate = 0.5;
    m.sync(300);
    expect(h.state).toBe('pending');
    m.sync(400);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(600);
    expect(m.probe(a).x).toBeCloseTo(250, 9);
  });

  it('keeps its seek while an anchor has yet to say when it starts', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false, anchor: { start: { after: 'first' } } });
    h.seek(150);
    m.sync(100);
    m.cue({ patch: hold, name: 'first', loop: false });
    m.sync(200);
    expect(h.state).toBe('pending');
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(400);
    expect(m.probe(a).x).toBeCloseTo(250, 9);
  });

  it('set to rate 0 starts on time and holds there until its rate is set again', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, loop: false, fade: { in: 100 } });
    const g = m.cue({ patch: hold, start: 500 });
    m.sync(100);
    h.rate = 0;
    g.rate = 0;
    m.sync(484);
    expect(m.probe(a).gain).toBe(1);
    m.sync(500);
    expect(h.state).toBe('live');
    expect(m.probe(a)).toEqual({ x: 0, gain: 0.5 });
    m.sync(700);
    expect(m.probe(a)).toEqual({ x: 0, gain: 0.5 });
    h.rate = 1;
    m.sync(800);
    expect(m.probe(a).x).toBeCloseTo(100, 9);
  });

  it('set to a rate with a ramp takes the ramp from its start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, loop: false });
    h.rate = 0;
    m.sync(100);
    h.ramp(1, 200);
    m.sync(600);
    // A rate climbing 0 to 1 over 200 ms has run 25 voice ms by halfway.
    expect(m.probe(a).x).toBeCloseTo(25, 9);
  });

  it('freezing before shows the frame it will start on, and does not play ahead of its start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, loop: false, freeze: 'before' });
    expect(m.probe(a).x).toBe(0);
    h.seek(150);
    for (const t of [100, 360, 484]) {
      m.sync(t);
      expect(m.probe(a).x, `at ${t}`).toBeCloseTo(150, 9);
    }
    m.sync(600);
    expect(m.probe(a).x).toBeCloseTo(250, 9);
  });

  it.each([undefined, 75])('restores the pending frame for an authored seek of %s', (seek) => {
    const m = mix<Part, Pose>(K, { lanes, history: { ms: 1000, tape } });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, seek, freeze: 'before' });
    m.sync(100);
    const frame = m.seq;
    expect(m.probe(a).x).toBeCloseTo(seek ?? 0, 9);
    m.sync(200);
    h.seek(150);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(300);
    m.seek({ frame });
    expect(h.state).toBe('pending');
    expect(m.probe(a).x).toBeCloseTo(seek ?? 0, 9);
  });

  it('sought past its end has played when it starts', async () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, start: 500, loop: false });
    h.seek(900);
    m.sync(484);
    expect(h.state).toBe('pending');
    m.sync(500);
    expect(m.probe(a).x).toBe(0);
    expect(h.state).toBe('done');
    expect(await h.played).toBe(true);
  });

  it('faded, its start passing mid-fade, and raised, began: a seek back finds it live', () => {
    const run = (fadeIt: boolean) => {
      const m = mix<Part, Pose>(K, { lanes, history: { ms: 100_000, tape } });
      m.sync(0);
      const owner = m.owns({});
      const h = m.cue({ patch: ramp, owner, start: 100, loop: true });
      m.probe(a);
      if (fadeIt) h.fade({ over: 1000 });
      m.sync(200);
      m.probe(a);
      if (fadeIt) h.rise({ over: 0 });
      m.sync(250);
      m.probe(a);
      const risen = m.seq;
      // Its owner sought before its start leaves it live, which only its having begun says.
      owner.seek(50);
      m.sync(260);
      const sought = m.seq;
      m.sync(300);
      const seen: [number, string][] = [];
      for (const frame of [sought, risen]) {
        m.seek({ frame });
        seen.push([m.probe(a).x, h.state]);
      }
      return seen;
    };
    expect(run(true)).toEqual(run(false));
    expect(run(true).map(([, state]) => state)).toEqual(['live', 'live']);
  });
});

it('starts a scheduled fade before the pending voice starts', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: ramp, start: 500, loop: false });
  h.fade({ at: 100, over: 50 });
  m.sync(125);
  expect(h.state).toBe('fading');
  m.sync(150);
  expect(h.state).toBe('done');
  m.sync(550);
  expect(m.probe(a).x).toBe(0);
  m.close();
});
