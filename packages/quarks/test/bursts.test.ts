import { kit, mix, patch } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { channels, drive, type Emission } from '../src/index.js';
import { born, hold, type Spot, system } from './fixtures.js';

const K = kit<Emission>(channels);
const a: Spot = { id: 'a' };
const b: Spot = { id: 'b' };

// Sends one burst of `count`, and holds speed at 4 for its subject.
const pop = (count = 3) => popEvent({ count });

const popEvent = (event: unknown) =>
  patch<Spot, Emission, { sent: boolean }>(0, () => ({ speed: 4 }), {
    writes: ['speed'],
    state: () => ({ sent: false }),
    step: (st, _dt, _subject, setting) => {
      if (st.sent) return;
      st.sent = true;
      setting.send(event);
    },
  });

describe('bursts', () => {
  it("fires a burst at its own subject, with that subject's values, beside its rate", () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: pop(), subjects: [a], tags: ['sparks'] });
    m.cue({ patch: hold({ rate: 10 }), subjects: [a, b] });
    const q = drive(m, { kit: K, bursts: 'sparks' });
    q.attach(a, s, { at: [1, 0, 0] });
    q.attach(b, s, { at: [0, 2, 0] });
    for (let f = 0; f <= 3; f++) {
      m.sync(f * 100);
      q.write();
    }
    expect(
      born(s)
        .filter((p) => p.position.x === 1)
        .map((p) => p.startSpeed),
    ).toEqual(Array(6).fill(20));
    expect(
      born(s)
        .filter((p) => p.position.y === 2)
        .map((p) => p.startSpeed),
    ).toEqual(Array(3).fill(5));
  });

  it('drains only its own tag, and ignores a burst for a subject not attached', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: pop(), subjects: [a, b], tags: ['sparks'] });
    m.cue({ patch: pop(), subjects: [a], tags: ['other'] });
    const q = drive(m, { kit: K, bursts: 'sparks' });
    q.attach(a, s, { at: [0, 0, 0] });
    for (let f = 0; f < 3; f++) {
      m.sync(f * 100);
      m.probe(b);
      q.write();
    }
    expect(s.particleNum).toBe(3);
    expect(m.drain('other')).toHaveLength(1);
  });

  it("hands another driver on the mix the bursts it drained for that driver's subjects", () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    // A stateless send on a lane fires at the frame's first probe for every subject, so whichever
    // driver writes first drains the bursts of both.
    const every = patch<Spot, Emission>(
      0,
      (_t, _subject, setting) => {
        setting.send({ count: 1 });
        return { speed: 1 };
      },
      { writes: ['speed'] },
    );
    m.cue({ patch: every, subjects: [a, b], tags: ['sparks'] });
    const one = drive(m, { kit: K, bursts: 'sparks' });
    const two = drive(m, { kit: K, bursts: 'sparks' });
    one.attach(a, s, { at: [1, 0, 0] });
    two.attach(b, s, { at: [2, 0, 0] });
    for (let f = 0; f < 6; f++) {
      m.sync(f * 100);
      if (f % 2) {
        one.write();
        two.write();
      } else {
        two.write();
        one.write();
      }
    }
    expect(born(s).filter((p) => p.position.x === 1)).toHaveLength(6);
    expect(born(s).filter((p) => p.position.x === 2)).toHaveLength(6);
  });

  it('treats a count that is not finite as 0', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: pop(Number.POSITIVE_INFINITY), subjects: [a], tags: ['sparks'] });
    m.cue({ patch: pop(Number.NaN), subjects: [a], tags: ['sparks'] });
    const q = drive(m, { kit: K, bursts: 'sparks' });
    q.attach(a, s, { at: [0, 0, 0] });
    for (let f = 0; f < 3; f++) {
      m.sync(f * 100);
      q.write();
    }
    expect(s.particleNum).toBe(0);
  });

  it("emits later subjects' bursts when an earlier subject throws, then rethrows", () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: pop(), subjects: [a, b], tags: ['sparks'] });
    const q = drive(m, { kit: K, bursts: 'sparks' });
    q.attach(a, s, {
      at: () => {
        throw new Error('gone');
      },
    });
    q.attach(b, s, { at: [0, 2, 0] });
    m.sync(0);
    q.write();
    m.sync(100);
    expect(() => q.write()).toThrow('gone');
    expect(born(s).map((p) => p.position.y)).toEqual([2, 2, 2]);
  });

  it("keeps the other subjects' rate when one subject's rate throws for a frame", () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [1, 0, 0] });
    let fail = false;
    q.attach(b, s, {
      at: [0, 2, 0],
      rate: () => {
        if (fail) throw new Error('gone');
        return 0;
      },
    });
    for (let t = 0; t <= 1000; t += 100) {
      m.sync(t);
      fail = t === 500;
      if (fail) expect(() => q.write()).toThrow('gone');
      else q.write();
    }
    expect(born(s).filter((p) => p.position.x === 1)).toHaveLength(10);
  });
});

it.each([true, false])(
  'routes a valid event past a null payload to every attachment (%s)',
  (first) => {
    const m = mix<Spot, Emission>(K);
    m.cue({ patch: popEvent(null), subjects: [a], tags: ['sparks'] });
    m.cue({ patch: pop(3), subjects: [a], tags: ['sparks'] });
    const one = drive(m, { kit: K, bursts: 'sparks' });
    const two = drive(m, { kit: K, bursts: 'sparks' });
    const left = system();
    const right = system();
    one.attach(a, left, { at: [1, 0, 0] });
    two.attach(a, right, { at: [2, 0, 0] });
    for (const t of [0, 100]) {
      m.sync(t);
      (first ? one : two).write();
      (first ? two : one).write();
    }
    expect(born(left).map((p) => p.position.x)).toEqual([1, 1, 1]);
    expect(born(right).map((p) => p.position.x)).toEqual([2, 2, 2]);
  },
);

it('drops the queued burst when its subject fails to probe', () => {
  const m = mix<Spot, Emission>(K, { lanes: false });
  const q = drive(m, { kit: K, bursts: 'sparks' });
  const left = system();
  const right = system();
  q.attach(a, left, { at: [0, 0, 0] });
  q.attach(b, right, { at: [0, 0, 0] });
  m.cue({
    patch: patch(
      100,
      () => {
        throw new Error('bad pose');
      },
      { writes: ['size'] },
    ),
    subjects: [a],
  });
  m.sync(0);
  q.burst(a, 1);
  q.burst(b, 1);
  expect(() => q.write()).toThrow('bad pose');
  expect(left.particleNum).toBe(0);
  expect(right.particleNum).toBe(1);
});

it('saves a burst queued by an earlier emitter for the next write', () => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K });
  const right = system();
  q.attach(a, system(), {
    at: () => {
      q.burst(b, 2);
      return [0, 0, 0];
    },
  });
  q.attach(b, right, { at: [0, 0, 0] });
  m.sync(0);
  q.burst(a, 1);
  q.write();
  expect(right.particleNum).toBe(0);
  q.write();
  expect(right.particleNum).toBe(2);
});
