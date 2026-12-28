import { kit, type Mix, mix, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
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

/** Two drivers of one tag, with `a` attached to a system of its own on each. */
const pair = (m: Mix<Spot, Emission>) => {
  const make = () => {
    const q = drive(m, { kit: K, bursts: 'sparks' });
    const s = system();
    q.attach(a, s, { at: [0, 0, 0] });
    return { q, s };
  };
  return [make(), make()] as const;
};

it.each([true, false])(
  "drops a patch's burst with a frame whose probe fails, whichever driver drains it (%s)",
  (first) => {
    const m = mix<Spot, Emission>(K);
    const [one, two] = pair(m);
    const order = first ? [one, two] : [two, one];
    m.cue({ patch: pop(3), subjects: [a], tags: ['sparks'] });
    m.sync(0);
    for (const { q } of order) q.write();
    m.sync(100);
    const probe = m.probe.bind(m);
    // The burst is sent as the subject is probed, and then `one` alone fails.
    let failing = false;
    m.probe = ((subject, out) => {
      const pose = probe(subject, out);
      if (failing) throw new Error('bad pose');
      return pose;
    }) as typeof m.probe;
    for (const d of order) {
      failing = d === one;
      if (failing) expect(() => d.q.write()).toThrow('bad pose');
      else d.q.write();
    }
    failing = false;
    m.sync(200);
    for (const { q } of order) q.write();
    expect([one.s.particleNum, two.s.particleNum]).toEqual([0, 3]);
  },
);

describe('a burst waiting for a second driver when the mix is sought back', () => {
  const setup = () => {
    const m = mix<Spot, Emission>(K, { history: { ms: 10_000, tape } });
    const [one, two] = pair(m);
    m.sync(0);
    one.q.write();
    two.q.write();
    // Sent on the frame at 300, and drained by the first driver alone.
    m.cue({ patch: pop(3), subjects: [a], tags: ['sparks'], start: 250 });
    for (let t = 100; t <= 500; t += 100) {
      m.sync(t);
      one.q.write();
      if (t < 300) two.q.write();
    }
    expect([one.s.particleNum, two.s.particleNum]).toEqual([3, 0]);
    return { m, one, two };
  };

  it('goes where it was sent later, and comes once as the tape sends it again', () => {
    const { m, one, two } = setup();
    two.q.burst(a, 1);
    m.seek(200);
    two.q.write();
    // Only the host's own burst, which is on no tape.
    expect(two.s.particleNum).toBe(1);
    for (let t = 600; t <= 900; t += 100) {
      m.sync(t);
      one.q.write();
      two.q.write();
    }
    expect([one.s.particleNum, two.s.particleNum]).toEqual([6, 4]);
  });

  it('stays where it was sent by then, as the tape does not send it again', () => {
    const { m, one, two } = setup();
    m.seek(400);
    two.q.write();
    expect(two.s.particleNum).toBe(3);
    m.sync(600);
    one.q.write();
    two.q.write();
    expect([one.s.particleNum, two.s.particleNum]).toEqual([3, 3]);
  });
});

it('takes an attachment made inside a patch, and its bursts', () => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K, bursts: 'sparks' });
  const s = system();
  let made = false;
  m.cue({
    patch: patch<Spot, Emission>(
      0,
      () => {
        if (!made) q.attach(a, s, { at: [0, 0, 0] });
        made = true;
        return { speed: 1 };
      },
      { writes: ['speed'] },
    ),
    subjects: [b],
  });
  m.cue({ patch: pop(3), subjects: [a], tags: ['sparks'] });
  for (const t of [0, 100, 200]) {
    m.sync(t);
    m.probe(b);
    q.write();
  }
  expect(s.particleNum).toBe(3);
});
