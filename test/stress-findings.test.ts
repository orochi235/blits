import { createHistory as tape } from '@weasel-js/history';
import { expect, test } from 'vitest';
import { kit, max, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { condense } from '../src/engine/time/fit.js';
import { MOST } from '../src/engine/time/limits.js';
import { VoiceHandle } from '../src/engine/voice/handle.js';
import type { Voice } from '../src/engine/voice/voice.js';
import type { Handle, Mix, MixOptions, OwnerHandle } from '../src/types.js';
import { tween } from '../src/values/motion/motion.js';
import { keys } from '../src/values/motion/patch.js';
import { memoryStore } from './store.js';

// What the stress demos in apps/stress found. Each `test.fails` asserts the documented behavior and
// fails today; once blits is fixed it starts failing, and its `.fails` comes off.

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
const ramp = (ms: number, from: number, to: number) =>
  keys<Part, Pose>(
    ms,
    [
      { at: 0, delta: { x: from } },
      { at: 1, delta: { x: to } },
    ],
    { ease: 'linear' },
  );

const x = (m: Mix<Part, Pose>, at: number) => {
  m.sync(at);
  return m.probe(a).x;
};

// CHANGELOG 0.16.0: "turning an owner back (a rate below 0) brings back the children that already
// left, so playback reverses completely". A direct child of the reel does come back.
const nested: Record<string, (m: Mix<Part, Pose>, reel: OwnerHandle<Part>) => OwnerHandle<Part>> = {
  'an owner': (m, reel) => m.owns({ owner: reel, start: 0 }),
  'a span': (m, reel) => m.span({ owner: reel, start: 0, duration: 300 }),
  'a span in a span': (m, reel) =>
    m.span({ owner: m.span({ owner: reel, start: 0, duration: 300 }), duration: 300 }),
};
for (const [kind, holder] of Object.entries(nested)) {
  test(`a clip under ${kind} under a reel turned back comes back as the reel runs back over it`, () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const reel = m.owns({ start: 0 });
    // Keeps the reel playing after the clip has left.
    m.cue({ owner: reel, patch: ramp(300, 0, 1), loop: true, start: 0, subjects: [{ id: 'k' }] });
    const inner = holder(m, reel);
    m.cue({
      owner: inner,
      patch: ramp(300, 100, 400),
      loop: false,
      ...(kind === 'an owner' ? { start: 0 } : {}),
    });
    expect(x(m, 250)).toBe(350);
    x(m, 500);
    reel.rate = -1;
    // The reel reads 300 at mix 700 and 250 at 750.
    expect(x(m, 750)).toBeCloseTo(350, 9);
  });
}

// docs/schema.html, Time: "a stateless patch reads the same at any rate".
test('a span lays out its children the same at any frame rate', () => {
  const at300 = (stepMs: number) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const s = m.span({ start: 0, duration: 500, order: 'stagger', share: 0.9 });
    m.cue({
      owner: s,
      patch: ramp(200, 0, 1000),
      subjects: [{ id: 'first' }],
      loop: false,
      faster: 3,
      slower: 3,
    });
    m.cue({
      owner: s,
      patch: ramp(400, 0, 1000),
      subjects: [a],
      loop: false,
      faster: 3,
      slower: 3,
    });
    // The second starts at 155.2 and the first ends at 172.4: a 25 ms step puts no frame between.
    for (let t = stepMs; t <= 300; t += stepMs) m.sync(t);
    return m.probe(a).x;
  };
  expect(at300(10)).toBeCloseTo(420, 6);
  expect(at300(25)).toBeCloseTo(420, 6);
});

test('queued, staggered and nested spans read the same at 24, 30, 40, 60, 61, 120 and 1000 fps', () => {
  const ids = ['q1', 'q2', 'q3', 's1', 's2', 'n1', 'n2', 'n3'].map((id) => ({ id }));
  const [q1, q2, q3, s1, s2, n1, n2, n3] = ids as [Part, Part, Part, Part, Part, Part, Part, Part];
  const fit = { loop: false, faster: 2, slower: 2 } as const;
  const run = (fps: number) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const queue = m.span({ start: 0, duration: 600 });
    m.cue({ owner: queue, patch: ramp(150, 0, 1000), subjects: [q1], ...fit });
    m.cue({ owner: queue, patch: ramp(250, 0, 1000), subjects: [q2], ...fit });
    m.cue({ owner: queue, patch: ramp(300, 0, 1000), subjects: [q3], ...fit });
    const stagger = m.span({ start: 0, duration: 500, order: 'stagger', share: 0.9 });
    m.cue({
      owner: stagger,
      patch: ramp(200, 0, 1000),
      subjects: [s1],
      ...fit,
      faster: 3,
      slower: 3,
    });
    m.cue({
      owner: stagger,
      patch: ramp(400, 0, 1000),
      subjects: [s2],
      ...fit,
      faster: 3,
      slower: 3,
    });
    const outer = m.span({ start: 0, duration: 800 });
    const inner = m.span({ owner: outer, duration: 300 });
    m.cue({ owner: inner, patch: ramp(130, 0, 1000), subjects: [n1], ...fit });
    m.cue({ owner: inner, patch: ramp(210, 0, 1000), subjects: [n2], ...fit });
    m.cue({ owner: outer, patch: ramp(370, 0, 1000), subjects: [n3], ...fit });
    const checks = Array.from({ length: 20 }, (_, i) => 37 + 50 * i);
    const steps = Array.from({ length: Math.ceil(fps) }, (_, i) => ((i + 1) * 1000) / fps);
    const frames = [...new Set([...steps, ...checks])].sort((p, q) => p - q);
    const reads: number[] = [];
    for (const t of frames) {
      m.sync(t);
      if (checks.includes(t)) for (const s of ids) reads.push(m.probe(s).x);
    }
    return reads;
  };
  const want = run(1000);
  for (const fps of [24, 30, 40, 60, 61, 120]) {
    const got = run(fps);
    for (const [i, v] of got.entries())
      expect(v, `${fps} fps, read ${i}`).toBeCloseTo(want[i] as number, 6);
  }
});

// The timeline demo: a child's end under an owner whose rate ramps through 0 was taken as the
// frame that noticed it, so the span re-fit from there and the layout followed the frame rate.
test('a span under an owner ramping back lays out as one at rate 1, up to where it turns', () => {
  const build = () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const reel = m.owns({ start: 0 });
    const s = m.span({ owner: reel, start: 0, duration: 500, order: 'stagger', share: 0.5 });
    for (const [ms, subject] of [
      [200, { id: 'first' }],
      [250, { id: 'second' }],
      [400, a],
    ] as const)
      m.cue({
        owner: s,
        patch: ramp(ms, 0, 1000),
        subjects: [subject],
        loop: false,
        faster: 3,
        slower: 3,
      });
    return { m, reel };
  };
  const { m, reel } = build();
  for (let f = 1; f <= 18; f++) {
    if (f === 4) reel.ramp(-1, 900);
    m.sync((f * 1000) / 60);
  }
  // From mix 50 the reel reads 50 + dt - dt² / 900: 230.56 at mix 300.
  const fresh = build().m;
  for (let t = 1; t <= 230; t++) fresh.sync(t);
  fresh.sync(50 + 250 - 250 ** 2 / 900);
  expect(fresh.probe(a).x).toBeGreaterThan(0);
  expect(m.probe(a).x).toBeCloseTo(fresh.probe(a).x, 6);
});

// docs/schema.html, Score, Seeking: "mix.seek(t) moves the live mix to mix time t, as it stood at the end of
// that frame, and it plays on from there"; an owner placed by `start: 2000` does.
test('an owner anchored to start at 2000 has not started after a seek back to 1000', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const o = m.owns({ anchor: { start: 2000 } });
  m.cue({ owner: o, patch: ramp(300, 100, 400), loop: false, start: 0 });
  expect(x(m, 2100)).toBe(200);
  m.seek(1000);
  expect(x(m, 2200)).toBe(0);
});

// docs/schema.html, Score, Seeking, Back: "Voices that left after it are back on the handles the host
// holds"; the same voice under an owner stays back. So do one placed by `out`, and a loop.
const anchoredOut = {
  'end at 4000': { anchor: { end: 4000 } },
  'out at 4000': { anchor: { out: 4000 } },
  'end at 4000, looping': { anchor: { end: 4000 }, loop: true },
} as const;
for (const [form, spec] of Object.entries(anchoredOut))
  test(`a voice anchored to ${form} stays back after a seek to 1000`, () => {
    const make = () => {
      const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
      m.sync(0);
      const h = m.cue({ patch: ramp(300, 0, 100), loop: false, freeze: 'after', ...spec });
      return { m, h };
    };
    const fresh = make();
    const want = [1000, 1001].map((t) => [x(fresh.m, t), fresh.h.state]);
    const { m, h } = make();
    x(m, 1000);
    x(m, 5000);
    m.seek(1000);
    expect([m.probe(a).x, h.state]).toEqual(want[0]);
    expect([x(m, 5001), h.state]).toEqual(want[1]);
  });

// docs/schema.html, Score: "A placement that waits on itself is refused at cue." Here q2 starts off
// q1's coast, which q1's out does not move, so nothing waits on itself; by tag it is taken.
test('a cue whose out names its follow’s start, the follow starting off its coast, is taken', () => {
  const L = kit<{ level: number }>({ level: max() });
  const step = () => keys<Part, { level: number }>(100, [{ at: 1, delta: { level: 1 } }]);
  const m = mix<Part, { level: number }>(L);
  m.sync(0);
  m.cue({
    patch: step(),
    name: 'q1',
    freeze: 'after',
    anchor: { out: { of: 'q2', mark: 'start' } },
  });
  m.cue({
    patch: step(),
    name: 'q2',
    freeze: 'after',
    anchor: { start: { of: 'q1', mark: 'coast', by: 50 } },
  });
  m.sync(16);
  const at = (name: string, mark: string) =>
    m.marks(0, 1000).find((k) => k.name === name && k.mark === mark)?.timestamp;
  expect([at('q1', 'out'), at('q2', 'start')]).toEqual([150, 150]);
});

// docs/schema.html, Score, Seeking: a mix sought back plays on "as it stood at the end of that
// frame"; and CHANGELOG 0.16.0, turning an owner back "reverses completely". A stagger span run back
// over and played forward again, then sought back into, reads as one played straight through.
test('a span the reel ran back over keeps its layout forward again and through a seek', () => {
  const parts = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  const make = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const reel = m.owns({ start: 0 });
    m.cue({
      owner: reel,
      patch: ramp(10_000, 0, 1),
      start: 0,
      loop: false,
      subjects: [{ id: 'k' }],
    });
    const s = m.span({ owner: reel, start: 0, duration: 1000, order: 'stagger', share: 0.5 });
    parts.forEach((p, i) => {
      const patch = ramp(600 - 50 * i, 100, 400);
      m.cue({ owner: s, patch, subjects: [p], loop: false, faster: 3, slower: 3 });
    });
    return { m, reel };
  };
  const read = (m: Mix<Part, Pose>) => parts.map((p) => m.probe(p).x);
  const fresh = make();
  const straight = new Map<number, number[]>();
  for (let t = 10; t <= 900; t += 10) {
    fresh.m.sync(t);
    straight.set(t, read(fresh.m));
  }
  const { m, reel } = make();
  let at = 0;
  let host = 0;
  const to = (end: number, check: boolean) => {
    reel.rate = end > at ? 1 : -1;
    while (at !== end) {
      host += 10;
      at += reel.rate * 10;
      m.sync(host);
      if (check && reel.rate > 0)
        for (const [i, v] of read(m).entries())
          expect(v).toBeCloseTo(straight.get(at)?.[i] as number, 9);
    }
  };
  // Turned back before a ends, so no fit has changed a rate yet: see the test after this one.
  to(400, false);
  to(50, false);
  to(300, true);
  // Mix time 800 is where the reel read 100 on its way forward again.
  m.seek(800);
  at = 100;
  to(900, true);
});

// A span its clock ran back over keeps the layout it made going forward, so a child cued into it
// then queues after the ones it holds.
test('a child cued into a queue span the reel ran back over plays after its siblings', () => {
  const [p, q, n] = ['p', 'q', 'n'].map((id) => ({ id })) as [Part, Part, Part];
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  m.cue({ owner: reel, patch: ramp(10_000, 0, 1), start: 0, loop: false, subjects: [{ id: 'k' }] });
  const s = m.span({ owner: reel, start: 0, duration: 1000 });
  for (const subject of [p, q])
    m.cue({ owner: s, patch: ramp(200, 0, 100), subjects: [subject], loop: false });
  let host = 0;
  const step = (n: number) => {
    for (let i = 0; i < n; i++) {
      host += 10;
      m.sync(host);
    }
  };
  step(30);
  reel.rate = -1;
  step(25);
  m.cue({ owner: s, patch: ramp(200, 0, 100), subjects: [n], loop: false });
  reel.rate = 1;
  // The reel reads 50, and runs on 10 ms a frame: q plays 200 to 400, n 400 to 600.
  step(24);
  expect(m.probe(q).x).toBeCloseTo(45, 9);
  expect(m.probe(n).x).toBe(0);
  step(20);
  expect(m.probe(q).x).toBe(0);
  expect(m.probe(n).x).toBeCloseTo(45, 9);
});

// CHANGELOG 0.16.0: turning an owner back "reverses completely". A fit changes a playing child's
// rate as a sibling ends, and the child's clock run back reads its new rate all the way back.
test('a child a fit sped up reads, run back over, what it read going forward', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  m.cue({ owner: reel, patch: ramp(10_000, 0, 1), start: 0, loop: false, subjects: [{ id: 'k' }] });
  const s = m.span({ owner: reel, start: 0, duration: 1000, order: 'stagger', share: 0.9 });
  for (const [i, id] of ['first', 'a', 'c', 'd', 'e'].entries())
    m.cue({
      owner: s,
      patch: ramp(600 - 50 * i, 100, 400),
      subjects: [id === 'a' ? a : { id }],
      loop: false,
      faster: 3,
      slower: 3,
    });
  // The first ends near 262 and the fit then speeds a up, which started near 236.
  const forward = x(m, 250);
  const later = x(m, 300);
  reel.rate = -1;
  expect(x(m, 350)).toBeCloseTo(forward, 9);
  // And forward again, the fit speeds it up where it did before.
  reel.rate = 1;
  expect(x(m, 400)).toBeCloseTo(later, 9);
});

// docs/schema.html, Score: "A placement that waits on itself is refused at cue." Picked by tag, a
// starts after b and b after a.
test('a loop of placements picked by tag is refused at cue', () => {
  const L = kit<{ level: number }>({ level: max() });
  const step = () => keys<Part, { level: number }>(100, [{ at: 1, delta: { level: 1 } }]);
  const m = mix<Part, { level: number }>(L);
  m.cue({ patch: step(), tags: ['a'], anchor: { start: { after: { tag: 'b' } } } });
  expect(() =>
    m.cue({ patch: step(), tags: ['b'], anchor: { start: { after: { tag: 'a' } } } }),
  ).toThrow(/waits on itself/);
});

// docs/schema.html, owner `seek`: "Moves the owner's clock, and every child's phase with it"; a span
// "fits again when a child joins and when one leaves". A jump past a child fits the rest from where it
// ended on the span's clock, though the reel's clock now puts that before the mix began.
test('a reel sought past a span child lays out the rest of the span as played straight through', () => {
  const [p, q, r] = ['p', 'q', 'r'].map((id) => ({ id })) as [Part, Part, Part];
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  const s = m.span({ owner: reel, start: 0, duration: 3000 });
  for (const subject of [p, q, r])
    m.cue({
      owner: m.span({ owner: s, duration: 1000 }),
      patch: ramp(500, 100, 400),
      subjects: [subject],
      loop: false,
    });
  m.sync(50);
  reel.seek(1100);
  m.sync(100);
  // The reel reads 1200: q's span, 1000 to 2000, is 200 ms in, and r's has yet to start.
  m.sync(150);
  expect([m.probe(q).x, m.probe(r).x]).toEqual([220, 0]);
});

// docs/schema.html, Time: "a stateless patch reads the same at any rate". Two children of a span end
// between two frames, the later cued first: each fit is taken in the order the ends came, so the
// first end's fit, which speeds up the other, moves where that one ends.
test('a span whose children end in one frame, the later cued first, reads the same at any frame rate', () => {
  const lens = [700, 300, 400, 800];
  const parts = lens.map((_, i) => ({ id: `p${i}` }));
  const run = (step: number) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const s = m.span({ start: 0, duration: 1000, order: 'stagger', share: 0.5 });
    for (const [i, ms] of lens.entries())
      m.cue({
        owner: s,
        patch: ramp(ms, 0, 1000),
        subjects: [parts[i] as Part],
        loop: false,
        faster: 3,
        slower: 3,
      });
    const reads: number[] = [];
    let time = 0;
    for (const at of [150, 310, 470, 630, 790, 950]) {
      const from = time;
      const n = Math.ceil((at - from) / step - 1e-9);
      for (let j = 1; j <= n; j++) {
        time = j === n ? at : from + ((at - from) * j) / n;
        m.sync(time);
      }
      for (const p of parts) reads.push(m.probe(p).x);
    }
    return reads;
  };
  const want = run(1);
  for (const step of [1000 / 60, 25, 1000 / 30, 50])
    for (const [i, v] of run(step).entries())
      expect(v, `${step} ms frames, read ${i}`).toBeCloseTo(want[i] as number, 6);
});

// CHANGELOG 0.16.0: turning an owner back "reverses completely"; docs/schema.html, owner `seek`:
// "Moves the owner's clock, and every child's phase with it". A fit that skips a child is undone
// with the clock: before where it was skipped, the child reads what it read going forward.
for (const how of ['sought back', 'run back', 'sought past it and back'])
  test(`a span whose fit skipped children reads, ${how} before the skip and forward again, as played straight`, () => {
    const lens = [858, 1244, 744, 842, 840, 953, 507, 1557, 1211, 1497];
    const parts = lens.map((_, i) => ({ id: `p${i}` }));
    const make = () => {
      const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
      m.sync(0);
      const reel = m.owns({ start: 0 });
      m.cue({
        owner: reel,
        patch: ramp(10_000, 0, 1),
        start: 0,
        loop: false,
        subjects: [{ id: 'k' }],
      });
      const s = m.span({ owner: reel, start: 0, duration: 2000, order: 'stagger', share: 0.5 });
      for (const [i, p] of parts.entries())
        m.cue({
          owner: s,
          patch: ramp(lens[i] as number, 100, 400),
          subjects: [p],
          loop: false,
          faster: 3,
          slower: 3,
        });
      return { m, reel };
    };
    const read = (m: Mix<Part, Pose>) => parts.map((p) => m.probe(p).x);
    const fresh = make().m;
    for (let t = 10; t <= 60; t += 10) fresh.sync(t);
    const { m, reel } = make();
    let host = 0;
    const to = (end: number) => {
      while (host < end) {
        host += 10;
        m.sync(host);
      }
    };
    if (how === 'sought past it and back') {
      to(10);
      reel.seek(5000);
      to(30);
      reel.seek(40);
      to(50);
    } else {
      to(500);
      if (how === 'sought back') {
        reel.seek(50);
        to(510);
      } else {
        reel.rate = -1;
        to(940);
      }
    }
    // The reel reads 60, and runs on with the fresh one.
    reel.rate = 1;
    for (let t = 60; t <= 1000; t += 10) {
      if (t > 60) {
        to(host + 10);
        fresh.sync(t);
      }
      for (const [i, v] of read(m).entries())
        expect(v, `${parts[i]?.id} at ${t}`).toBeCloseTo(read(fresh)[i] as number, 9);
    }
  });

// The same rule, where a cue partway through makes the fit skip the children it held.
test('a span a late cue made skip children reads, sought back before the skip and forward again, as played straight', () => {
  const lens = [400, 1200, 1200, 900, 900];
  const parts = [...lens, 0].map((_, i) => ({ id: `p${i}` }));
  const make = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const reel = m.owns({ start: 0 });
    m.cue({
      owner: reel,
      patch: ramp(10_000, 0, 1),
      start: 0,
      loop: false,
      subjects: [{ id: 'k' }],
    });
    const s = m.span({ owner: reel, start: 0, duration: 2400, order: 'stagger', share: 0.4 });
    const add = (i: number, ms: number) =>
      m.cue({
        owner: s,
        patch: ramp(ms, 100, 400),
        subjects: [parts[i] as Part],
        loop: false,
        faster: 1.5,
      });
    for (const [i, ms] of lens.entries()) add(i, ms);
    return { m, reel, s, late: () => add(lens.length, 6000) };
  };
  const read = (m: Mix<Part, Pose>) => lens.map((_, i) => m.probe(parts[i] as Part).x);
  const { m, reel, s, late } = make();
  const want = new Map<number, number[]>();
  for (let t = 10; t <= 700; t += 10) {
    m.sync(t);
    want.set(t, read(m));
    if (t !== 600) continue;
    expect(s.result?.skipped).toBe(0);
    late();
    expect(s.result?.skipped).toBeGreaterThan(0);
  }
  reel.seek(50);
  for (let t = 60; t <= 700; t += 10) {
    m.sync(650 + t);
    // At 600 itself the skip has been made: `want` was read just before it.
    if (t === 600) continue;
    for (const [i, v] of read(m).entries())
      expect(v, `${parts[i]?.id} at ${t}`).toBeCloseTo((want.get(t) as number[])[i] as number, 9);
  }
});

// docs/schema.html, owner `seek`: "Moves the owner's clock, and every child's phase with it". A
// reel sought past a span lays it out in that one frame as played straight through: its children
// start and end in the order they would have, each fit from where the one before left it.
test('a reel sought past a stagger span, then back into it, reads as played straight', () => {
  const lens = [958, 300, 600, 700, 450, 800, 1100, 500, 900, 1300];
  const parts = lens.map((_, i) => ({ id: `p${i}` }));
  const make = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const reel = m.owns({ start: 0 });
    m.cue({
      owner: reel,
      patch: ramp(10_000, 0, 1),
      start: 0,
      loop: false,
      subjects: [{ id: 'k' }],
    });
    const s = m.span({ owner: reel, start: 0, duration: 2000, order: 'stagger', share: 0.5 });
    for (const [i, p] of parts.entries())
      m.cue({
        owner: s,
        patch: ramp(lens[i] as number, 100, 400),
        subjects: [p],
        loop: false,
        faster: 3,
        slower: 3,
      });
    return { m, reel };
  };
  const fresh = make().m;
  for (let t = 10; t <= 900; t += 10) fresh.sync(t);
  const { m, reel } = make();
  m.sync(10);
  reel.seek(5000);
  m.sync(20);
  reel.seek(890);
  m.sync(30);
  for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.probe(p).x, 9);
});

// The same, sought back to before the span's first end and played on: the layout made in the frame
// that passed it stands, and no child left quiet ahead is taken as gone from the fit.
test('a reel sought past a stagger span, then back before it, plays it on as played straight', () => {
  const lens = [958, 300, 600, 700, 450, 800, 1100, 500, 900, 1300];
  const parts = lens.map((_, i) => ({ id: `p${i}` }));
  const make = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const reel = m.owns({ start: 0 });
    m.cue({
      owner: reel,
      patch: ramp(10_000, 0, 1),
      start: 0,
      loop: false,
      subjects: [{ id: 'k' }],
    });
    const s = m.span({ owner: reel, start: 0, duration: 2000, order: 'stagger', share: 0.5 });
    for (const [i, p] of parts.entries())
      m.cue({
        owner: s,
        patch: ramp(lens[i] as number, 100, 400),
        subjects: [p],
        loop: false,
        faster: 3,
        slower: 3,
      });
    return { m, reel };
  };
  const fresh = make().m;
  const { m, reel } = make();
  m.sync(10);
  reel.seek(5000);
  m.sync(20);
  reel.seek(0);
  for (let t = 10; t <= 2000; t += 10) {
    fresh.sync(t);
    m.sync(20 + t);
    for (const p of parts) expect(m.probe(p).x, `${p.id} at ${t}`).toBeCloseTo(fresh.probe(p).x, 9);
  }
});

// docs/schema.html, Score, Seeking: "mix.seek(t) moves the live mix to mix time t, as it stood at
// the end of that frame". A span is not fitted again at the moment sought, which a span played
// straight through never is, and its result is what it was then.
test('a mix sought back into a span plays on as one played straight, its fit result as it was', () => {
  const lens = [958, 300, 600, 700, 450, 800, 1100, 500, 900, 1300];
  const parts = lens.map((_, i) => ({ id: `p${i}` }));
  const make = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.sync(0);
    const s = m.span({ start: 0, duration: 2000, order: 'stagger', share: 0.5 });
    for (const [i, p] of parts.entries())
      m.cue({
        owner: s,
        patch: ramp(lens[i] as number, 100, 400),
        subjects: [p],
        loop: false,
        faster: 3,
        slower: 3,
      });
    return { m, s };
  };
  const fresh = make();
  for (let t = 10; t <= 1060; t += 10) fresh.m.sync(t);
  const { m, s } = make();
  for (let t = 10; t <= 1400; t += 10) m.sync(t);
  m.seek(1030);
  m.sync(1430);
  expect(s.result).toEqual(fresh.s.result);
  for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.m.probe(p).x, 9);
});

// The timeline demo, seeds 2, 3, 5 and 7: a reel sought forward while turned back passes the span
// children it crosses going forward, in order, as playing straight through does.
const lens = [958, 300, 600, 700, 450, 800, 1100, 500, 900, 1300];
const parts = lens.map((_, i) => ({ id: `p${i}` }));
const staggered = (outer = false) => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  m.cue({
    owner: reel,
    patch: ramp(10_000, 0, 1),
    start: 0,
    loop: false,
    subjects: [{ id: 'k' }],
  });
  const host = outer ? m.span({ owner: reel, start: 1000, duration: 2000 }) : undefined;
  const s = m.span({
    owner: host ?? reel,
    ...(host ? {} : { start: 1000 }),
    duration: 2000,
    order: 'stagger',
    share: 0.5,
  });
  for (const [i, p] of parts.entries())
    m.cue({
      owner: s,
      patch: ramp(lens[i] as number, 100, 400),
      subjects: [p],
      loop: false,
      faster: 3,
      slower: 3,
    });
  return { m, reel, s };
};
const played = (to: number, outer = false) => {
  const { m } = staggered(outer);
  for (let t = 10; t <= to; t += 10) m.sync(t);
  return m;
};

test('a reel sought past a span while turned back, then back into it, reads as played straight', () => {
  const fresh = played(1900);
  const { m, reel } = staggered();
  m.sync(500);
  reel.rate = -1;
  reel.seek(5000);
  m.sync(510);
  reel.rate = 1;
  m.sync(520);
  reel.seek(1890);
  m.sync(530);
  for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.probe(p).x, 9);
});

// Seed 2: children the reel ran back to their starts are kept quiet there; a seek forward past their
// ends brings each back and ends it in turn, so the span fits from those ends.
test('a reel run back before a span and sought past its children fits from each of their ends', () => {
  const fresh = played(1900);
  const { m, reel } = staggered();
  for (let t = 10; t <= 1600; t += 10) m.sync(t);
  reel.rate = -1;
  m.sync(2300);
  reel.rate = 1;
  reel.seek(1890);
  m.sync(2310);
  for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.probe(p).x, 9);
});

// Seed 7: the span holding the span lapses in the seek's frame too, not in a later one on the reel's
// clock running back, which put its leaving in the future, and a mix seek back then left it fading.
test('a span holding a span, passed by a seek while turned back, has left as of a mix seek back', () => {
  const fresh = played(1900, true);
  const { m, reel } = staggered(true);
  m.sync(500);
  reel.rate = -1;
  reel.seek(5000);
  for (let t = 510; t <= 600; t += 10) m.sync(t);
  m.seek(550);
  reel.rate = 1;
  m.sync(610);
  reel.seek(1890);
  m.sync(620);
  for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.probe(p).x, 9);
});

// A span turned back and sought forward passes the children it crosses in order, as a reel does,
// whether a reel or a span holds it.
for (const outer of [false, true])
  test(`a span held by ${outer ? 'a span' : 'a reel'}, sought forward while turned back, reads as played straight`, () => {
    const fresh = played(1900, outer);
    const { m, s } = staggered(outer);
    for (let t = 10; t <= 1500; t += 10) m.sync(t);
    s.rate = -1;
    m.sync(1510);
    s.seek(900);
    m.sync(1520);
    s.rate = 1;
    m.sync(1530);
    for (const p of parts) expect(m.probe(p).x, p.id).toBeCloseTo(fresh.probe(p).x, 9);
  });

// A span held by a span, overrunning so that each child's end has the outer span retime it. Sought
// forward while turned back, it stays turned back: a seek moves its position, and the outer span's
// fits leave a child its handle turned back alone. A mix seek back finds it as it stood.
test('a span held by a span stays turned back on a seek forward, whatever its span fits on the way', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  const host = m.span({ owner: reel, start: 1000, duration: 2000 });
  const s = m.span({
    owner: host,
    duration: 2000,
    order: 'stagger',
    share: 0.5,
    spill: 'overrun',
    fit: condense(),
    faster: 3,
    slower: 3,
  });
  for (const [i, p] of parts.entries())
    m.cue({ owner: s, patch: ramp(lens[i] as number, 100, 400), subjects: [p], loop: false });
  for (let t = 10; t <= 1300; t += 10) m.sync(t);
  const fitted = s.rate;
  s.rate = -1;
  m.sync(1310);
  s.seek(2000);
  m.sync(1320);
  const rate = s.rate;
  expect(rate).toBe(-1);
  expect(fitted).toBeGreaterThan(0);
  const read = (from: number) => {
    const out: number[] = [];
    for (let t = from; t < from + 200; t += 10) {
      m.sync(t);
      for (const p of parts) out.push(m.probe(p).x);
    }
    return out;
  };
  const first = read(1330);
  m.seek(1320);
  expect(s.rate).toBe(rate);
  const again = read(1530);
  for (const [i, x] of first.entries()) expect(again[i], `reading ${i}`).toBeCloseTo(x, 9);
  m.seek(1310);
  expect(s.rate).toBe(-1);
});

// An overrunning span turned back and sought forward after a frame leaves the children it crosses
// waiting for the next frame, which starts them in order. A mix seek back to that frame leaves them
// waiting again, rather than started from the span's clock as sought, so the frame after fits alike.
for (const outer of [false, true])
  for (const to of [1800, 2000])
    test(`a mix seek back over a span ${outer ? 'a span holds' : 'a reel holds'}, sought to ${to} while turned back, fits as it played`, () => {
      const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
      m.sync(0);
      const reel = m.owns({ start: 0 });
      const host = outer ? m.span({ owner: reel, start: 1000, duration: 2000 }) : undefined;
      const s = m.span({
        owner: host ?? reel,
        ...(host ? {} : { start: 1000 }),
        duration: 2000,
        order: 'stagger',
        share: 0.5,
        spill: 'overrun',
        fit: condense(),
        faster: 3,
        slower: 3,
      });
      for (const [i, p] of parts.entries())
        m.cue({ owner: s, patch: ramp(lens[i] as number, 100, 400), subjects: [p], loop: false });
      for (let t = 10; t <= 1300; t += 10) m.sync(t);
      s.rate = -1;
      m.sync(1310);
      s.seek(to);
      m.sync(1320);
      const shown = () => ({ ...s.result, rate: s.rate, x: parts.map((p) => m.probe(p).x) });
      const live = shown();
      m.seek(1310);
      m.seek(1320);
      expect(shown()).toEqual(live);
    });

const leapt = (opts: MixOptions) => {
  const m = mix<Part, Pose>(K, opts);
  m.sync(0);
  const reel = m.owns({ start: 0 });
  const s = m.span({
    owner: reel,
    start: 1000,
    duration: 2000,
    order: 'stagger',
    share: 0.5,
    spill: 'overrun',
    fit: condense(),
    faster: 3,
    slower: 3,
  });
  for (const [i, p] of parts.entries())
    m.cue({ owner: s, patch: ramp(lens[i] as number, 100, 400), subjects: [p], loop: false });
  for (let t = 10; t <= 1300; t += 10) m.sync(t);
  s.rate = -1;
  m.sync(1310);
  s.seek(1800);
  return { m, s };
};

// With a store a seek reaches past memory, so the record of an owner's forward seek is kept past
// it too, though a later forward seek ages the memory out.
test('a seek back past memory with a store, over a span sought forward while turned back, fits as it played', async () => {
  const { m, s } = leapt({
    history: { ms: 100, tape, store: memoryStore() },
    keyOf: (p: Part) => p.id,
  });
  m.sync(1320);
  const shown = () => ({ ...s.result, rate: s.rate, x: parts.map((p) => m.probe(p).x) });
  const live = shown();
  for (let t = 1330; t <= 1700; t += 10) m.sync(t);
  s.seek(2500);
  for (let t = 1710; t <= 1800; t += 10) m.sync(t);
  await m.prepare(1310);
  m.seek(1310);
  m.seek(1320);
  expect(shown()).toEqual(live);
});

// A read ahead made between an owner's forward seek and the next frame starts the children the seek
// crossed from the owner's clock as sought, where the frame starts them in order. A copy given the
// mix's `leapt` set and an `owners` list still differs: by the end of its move it holds fewer
// children (2026-11-04).
test('a read ahead over a span sought forward while turned back reads as the next frame', () => {
  const { m } = leapt({ history: { ms: 10_000, tape } });
  const ahead = m.project(1320);
  const read = parts.map((p) => ahead.probe(p).x);
  m.sync(1320);
  expect(read).toEqual(parts.map((p) => m.probe(p).x));
});

// A motion subject met inside its stagger and not read once the stagger ran out has no run yet, but
// its next read shows it landed, so the mix is inert; a seek back to after the stagger ran out finds
// it so again (ruled 2026-12-16; it was not inert before).
for (const lanes of [true, false])
  test(`a motion subject met inside its stagger and never read lets the mix sleep once its first read would show it landed, after a seek back too, lanes ${lanes ? 'on' : 'off'}`, () => {
    const awake = (seekTo?: number) => {
      const m = mix<Part, Pose>(K, { lanes, history: { ms: 10_000, tape } });
      m.sync(0);
      m.cue({
        patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100, ease: 'linear' }),
        stagger: () => 200,
      });
      m.sync(10);
      m.probe(a);
      for (let t = 20; t <= 400; t += 10) m.sync(t);
      if (seekTo !== undefined) m.seek(seekTo);
      m.sync(410);
      const before = m.inert;
      // Read, it starts its run, already landed, and the mix still may sleep.
      m.probe(a);
      m.sync(1000);
      m.probe(a);
      return [before, m.inert];
    };
    expect(awake()).toEqual([true, true]);
    expect(awake(300)).toEqual([true, true]);
  });

// CHANGELOG 0.16.0: turning an owner back "reverses completely". A child the host sped up partway
// reads, run back over, what it read going forward, before the write as after it, and going forward
// again takes the write again where it was made.
test('a child whose handle sped it up reads, as its owner runs back over it, what it read going forward', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  const clip = m.cue({ owner: reel, patch: ramp(1000, 0, 1000), start: 0, loop: false });
  const forward: number[] = [];
  for (let t = 0; t <= 400; t += 10) {
    if (t === 200) clip.rate = 2;
    forward.push(x(m, t));
  }
  reel.rate = -1;
  for (let t = 410; t <= 700; t += 10)
    expect(x(m, t), `reel at ${800 - t}`).toBeCloseTo(forward[(800 - t) / 10] as number, 9);
  reel.rate = 1;
  for (let t = 710; t <= 1000; t += 10)
    expect(x(m, t), `reel at ${t - 600} again`).toBeCloseTo(forward[(t - 600) / 10] as number, 9);
});

const kept = (h: Handle<Part>) => {
  const v = VoiceHandle.voiceOf(h as unknown as VoiceHandle<Part, Pose>) as Voice<Part, Pose>;
  return v.stints?.length ?? 0;
};

for (const history of [true, false])
  test(`a child whose rate is written every frame keeps a bounded run of clocks and runs back over the latest${history ? ', under history' : ''}`, () => {
    const m = mix<Part, Pose>(K, history ? { history: { ms: 1000, tape } } : {});
    m.sync(0);
    const reel = m.owns({ start: 0 });
    const clip = m.cue({ owner: reel, patch: ramp(100_000, 0, 100_000), start: 0, loop: false });
    const forward: number[] = [];
    for (let t = 0; t < 6000; t += 10) {
      if (t > 0) clip.rate = 1 + ((t / 10) % 2);
      forward.push(x(m, t));
      expect(kept(clip)).toBeLessThan(3 * MOST);
    }
    reel.rate = -1;
    for (let t = 6000; t < 7000; t += 10)
      expect(x(m, t), `reel at ${11_980 - t}`).toBeCloseTo(forward[(11_980 - t) / 10] as number, 9);
  });

test('a child whose rate is written every frame to the rate it has keeps no clock for it', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.sync(0);
  const reel = m.owns({ start: 0 });
  const clip = m.cue({ owner: reel, patch: ramp(100_000, 0, 100_000), start: 0, loop: false });
  for (let t = 0; t < 1000; t += 10) {
    clip.rate = 1;
    x(m, t);
  }
  expect(kept(clip)).toBe(0);
});
