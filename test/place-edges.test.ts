import { createHistory as tape } from '@weasel-js/history';
import { expect, test } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { keys } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const ramp = (ms: number, from: number, to: number) =>
  keys<Part, Pose>(
    ms,
    [
      { at: 0, delta: { x: from } },
      { at: 1, delta: { x: to } },
    ],
    { ease: 'linear' },
  );

// OwnerSpec.seek: an owner cued backward "runs back from 0, before any child placed on its clock,
// so its children leave at once and it leaves with them".
test('an owner cued backward leaves with a child at 0 unplayed whether or not a frame lands on its start', () => {
  const a = { id: 'a' };
  const run = (frames: number[]) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ start: 45, rate: -1 });
    const h = m.cue({ owner: o, patch: ramp(200, 0, 100), subjects: [a], loop: false, start: 0 });
    for (const t of frames) m.sync(t);
    return [o.state, h.state];
  };
  expect(run([162])).toEqual(['done', 'done']);
  expect(run([45, 162])).toEqual(['done', 'done']);
});

// docs/schema.html, Time: "a stateless patch reads the same at any rate".
test('a span child placed at a start already past by a sibling lapsing starts in that frame', () => {
  const c = { id: 'c' };
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 5000 });
  const a = m.span({ owner: s, duration: 1000 });
  const b = m.span({ owner: s, duration: 1000 });
  m.cue({ owner: b, patch: ramp(1000, 0, 100), subjects: [c], loop: false });
  m.sync(100);
  // a reads 1050 at 100, so it lapsed at 50, and b and c start there.
  a.seek(1050);
  m.sync(110);
  expect(m.probe(c).x).toBeCloseTo(6, 9);
  m.sync(120);
  expect(m.probe(c).x).toBeCloseTo(7, 9);
});

// CHANGELOG 0.16.0 and 0.16.1: a span lays out its children the same at any frame rate.
test('a sibling queued after a span sought ahead starts where that span lapses, at any frame rate', () => {
  const b = { id: 'b' };
  const run = (frames: number[]) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 1000 });
    const inner = m.span({ owner: s, duration: 500 });
    m.cue({ owner: s, patch: ramp(300, 0, 100), subjects: [b], loop: false });
    m.sync(10);
    // Its clock reads 100 at 10: it lapses at 410, and b starts there, not at 500.
    inner.seek(100);
    for (const t of frames) m.sync(t);
    return m.probe(b).x;
  };
  expect(run(Array.from({ length: 51 }, (_, i) => 20 + 10 * i))).toBeCloseTo(110 / 3, 9);
  expect(run([520])).toBeCloseTo(110 / 3, 9);
});

// types/mix.ts `rate`: "a start ahead of a paused mix waits for the host's clock to reach it", and a seek back\nplays the recorded calls again as the host made them.
test('a voice cued with a start ahead of a paused mix waits for it after a seek back too', () => {
  const e = { id: 'e' };
  const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
  m.sync(0);
  m.sync(300);
  m.rate = 0;
  m.sync(400);
  // Host 700: the mix reads 300 until host 500, then runs at 1, so this starts at mix 500.
  m.cue({ patch: ramp(200, 0, 100), subjects: [e], loop: false, freeze: 'after', start: 700 });
  m.sync(500);
  m.rate = 1;
  const live: number[] = [];
  for (let t = 510; t <= 800; t += 10) {
    m.sync(t);
    live.push(m.probe(e).x);
  }
  expect([live[18], live[19], live[20]]).toEqual([0, 0, 5]);
  m.seek(200);
  // The next sync reads mix 210; the cue plays again at host 1000 + 200, the rate at 1000 + 300.
  const again: number[] = [];
  for (let t = 810; t <= 1400; t += 10) {
    m.sync(t);
    if (t >= 1110) again.push(m.probe(e).x);
  }
  expect(again).toEqual(live);
});

// docs/schema.html, Score, Seeking: a mix sought back lands "as it stood at the end of that frame" and\nplays on as it did.
test('a child its span was sought back before keeps its place through a mix seek back', () => {
  const [d, g] = [{ id: 'd' }, { id: 'g' }];
  const clip = { loop: false, freeze: 'after' } as const;
  const run = (sought: boolean) => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
    m.sync(0);
    const s = m.span({ duration: 1000 });
    m.sync(200);
    m.cue({ owner: s, patch: ramp(100, 0, 100), subjects: [d], ...clip });
    m.sync(400);
    s.seek(50);
    m.sync(410);
    m.sync(420);
    m.cue({ owner: s, patch: ramp(100, 0, 100), subjects: [g], ...clip });
    m.sync(430);
    if (sought) {
      m.seek(410);
      m.sync(440); // mix 420: the cue of g plays again
      m.sync(450); // 430
    }
    const reads: number[] = [];
    for (let k = 1; k <= 40; k++) {
      m.sync((sought ? 450 : 430) + 10 * k);
      reads.push(m.probe(d).x);
    }
    return reads;
  };
  const live = run(false);
  // The span reads 200 again at mix 550, where d starts over.
  expect([live[10], live[12]]).toEqual([0, expect.closeTo(10, 9)]);
  expect(run(true)).toEqual(live);
});

// The same, with an anchor in place of a span.
test('a child anchored to a sibling keeps its start through a mix seek back after an owner seek', () => {
  const [a, c] = [{ id: 'a' }, { id: 'c' }];
  const clip = { loop: false, freeze: 'after' } as const;
  const run = (sought: boolean) => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
    m.sync(0);
    const o = m.owns({ start: 0 });
    const ch = m.cue({
      owner: o,
      patch: ramp(100, 0, 100),
      subjects: [c],
      ...clip,
      start: 100,
      name: 'c',
    });
    m.cue({
      owner: o,
      patch: ramp(500, 0, 100),
      subjects: [a],
      ...clip,
      anchor: { start: { of: 'c', mark: 'end' } },
    });
    m.sync(50);
    ch.fade({ over: 50 });
    m.sync(300);
    o.seek(0);
    m.sync(310);
    if (sought) {
      m.sync(400);
      m.seek(300);
      m.sync(410);
    }
    const reads: number[] = [];
    for (let k = 1; k <= 60; k++) {
      m.sync((sought ? 410 : 310) + 10 * k);
      reads.push(m.probe(a).x);
    }
    return reads;
  };
  const live = run(false);
  // a starts over as the owner's clock reaches 100 again, at mix 400.
  expect([live[8], live[9]]).toEqual([0, expect.closeTo(2, 9)]);
  expect(run(true)).toEqual(live);
});

// docs/schema.html, Score, Seeking: a seek back plays the recorded calls again "in the frames they\nwere made in", and the mix plays on as it did.
test('a span child skipped by the fit at its cue lays out the same when a seek back plays the cue again', () => {
  const [b, c] = [{ id: 'b' }, { id: 'c' }];
  const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
  m.sync(467);
  const s = m.span({ duration: 300, order: 'stagger' });
  const fit = { loop: false, freeze: 'after', faster: 2, slower: 2 } as const;
  m.cue({ owner: s, patch: ramp(300, 0, 100), subjects: [c], ...fit });
  m.sync(483);
  // 284 ms left, 700 at twice speed is 350: the fit falls and jumps both to their ends.
  m.cue({ owner: s, patch: ramp(700, 0, 100), subjects: [b], ...fit });
  m.sync(499);
  const live = [m.probe(c).x, m.probe(b).x, s.result.skipped];
  expect(live).toEqual([100, 100, 2]);
  m.seek(467);
  m.sync(515); // mix 483: the cue of b plays again
  m.sync(531); // mix 499
  expect([m.probe(c).x, m.probe(b).x, s.result.skipped]).toEqual(live);
});

// The same: a child cued into a span running back waits there, played again too.
test('a child cued into a span running back plays when the span is sought into it, after a mix seek back too', () => {
  const e = { id: 'e' };
  const run = (sought: boolean, leave: boolean) => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
    m.sync(100);
    const s = m.span({ duration: 2000, spill: 'overrun' });
    m.sync(250);
    s.rate = -1;
    // At span 150, slowed to fill the budget: rate 0.5.
    const h = m.cue({
      owner: s,
      patch: ramp(700, 0, 100),
      subjects: [e],
      loop: false,
      freeze: 'after',
      faster: 2,
      slower: 2,
    });
    m.sync(300);
    if (sought) {
      m.seek(200);
      m.sync(350); // mix 250: the cue plays again
      m.sync(400); // 300
    }
    const base = sought ? 100 : 0;
    if (leave) {
      // Left to run back past its start, the child still to start leaves there, and a mix seek
      // to before then finds it waiting again.
      m.sync(base + 450);
      const left = h.state;
      m.seek(350); // a mix time, behind the frame clock by base
      return [left, h.state];
    }
    m.sync(base + 350);
    const state = h.state;
    s.seek(500);
    m.sync(base + 360);
    // The span reads 490: e is 340 ms in at half speed.
    return [state, m.probe(e).x];
  };
  expect(run(false, false)).toEqual(['pending', expect.closeTo(170 / 7, 9)]);
  expect(run(true, false)).toEqual(run(false, false));
  expect(run(false, true)).toEqual(['done', 'pending']);
  expect(run(true, true)).toEqual(['done', 'pending']);
});

test('a child a fit skips, cued at its start into a span running back, waits there after a seek to that frame', () => {
  const e = { id: 'e' };
  const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
  m.sync(0);
  const s = m.span({ duration: 600 });
  m.sync(200);
  s.rate = -1;
  m.sync(264);
  // At span 136, with 464 ms left for 500: skipped to its end.
  const h = m.cue({
    owner: s,
    patch: ramp(500, 0, 100),
    subjects: [e],
    loop: false,
    freeze: 'after',
  });
  const live = [h.state, m.probe(e).x, s.result.skipped];
  expect(live).toEqual(['pending', 0, 1]);
  m.sync(300);
  m.seek(264);
  expect([h.state, m.probe(e).x, s.result.skipped]).toEqual(live);
});

test('a child anchored to a sibling plays when its owner, at rate 0, is sought past both', () => {
  const [c, d] = [{ id: 'c' }, { id: 'd' }];
  const clip = { loop: false, freeze: 'after' } as const;
  const run = (rate: number, sought: boolean) => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
    m.sync(0);
    const o = m.owns({ start: 0 });
    m.cue({ owner: o, patch: ramp(200, 0, 100), subjects: [d], ...clip, start: 100, name: 'd' });
    m.cue({
      owner: o,
      patch: ramp(300, 0, 100),
      subjects: [c],
      ...clip,
      anchor: { start: { of: 'd', mark: 'in', by: 40 } },
    });
    m.sync(50);
    o.rate = rate;
    m.sync(100);
    o.seek(1000);
    if (sought) {
      m.sync(110);
      m.sync(200);
      m.seek(100);
    }
    m.sync(sought ? 210 : 110);
    return [m.probe(c).x, m.probe(d).x];
  };
  expect(run(1, false)).toEqual([100, 100]);
  expect(run(0, true)).toEqual([100, 100]);
  expect(run(0, false)).toEqual([100, 100]);
});

test('frees a parked position when its drop expires without another plot call', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 100, tape } });
  const a = { id: 'a' };
  m.plot([a], Float64Array.of(0, 0));
  m.sync(0);
  m.drop(a);
  const internal = m as unknown as Mixer<Part, Pose>;
  expect(internal.places?.free).toEqual([]);
  m.sync(200);
  expect(internal.places?.free).toEqual([0]);
  m.close();
});
