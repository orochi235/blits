import { kit, type Mix, mix, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import {
  type Behavior,
  ConeEmitter,
  type ConstantColor,
  ConstantValue,
  Vector4,
} from 'three.quarks';
import { describe, expect, it } from 'vitest';
import { drainers } from '../src/bursts.js';
import { channels, drive, type Emission } from '../src/index.js';
import { born, failing, hold, type Spot, system } from './fixtures.js';

const K = kit<Emission>(channels);
const a: Spot = { id: 'a' };
const b: Spot = { id: 'b' };

/** A first write, which owes nothing, then `frames` more, each `dt` ms on. */
function run(frames: number, dt: number, m: Mix<Spot, Emission>, w: () => void) {
  for (let f = 0; f <= frames; f++) {
    m.sync(f * dt);
    w();
  }
}

describe('drive', () => {
  it("gives each subject's particles its own start values and position on a shared system", () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 10, speed: 2, life: 0.5 }), subjects: [a] });
    m.cue({ patch: hold({ rate: 20, speed: 3 }), subjects: [b] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [1, 0, 0] });
    q.attach(b, s, { at: () => ({ x: 0, y: 2, z: 0 }) });
    run(10, 100, m, () => q.write());
    const fromA = born(s).filter((p) => p.position.x === 1);
    const fromB = born(s).filter((p) => p.position.y === 2);
    expect(fromA).toHaveLength(10);
    expect(fromB).toHaveLength(20);
    for (const p of fromA) expect([p.startSpeed, p.life]).toEqual([10, 1]);
    for (const p of fromB) expect([p.startSpeed, p.life]).toEqual([15, 2]);
    expect((s.startSpeed as ConstantValue).value).toBe(5);
  });

  it('emits exactly rate × time over many frames for a fractional rate', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 2.5 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(1000, 16, m, () => q.write());
    expect(s.particleNum).toBe(40);
  });

  it('counts exactly when the frame time is not a whole number of ms', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 7 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(1440, 1000 / 144, m, () => q.write());
    expect(s.particleNum).toBe(70);
  });

  it('treats a rate that is not finite as 0', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    const inf = m.cue({ patch: hold({ rate: Number.POSITIVE_INFINITY }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(2, 100, m, () => q.write());
    expect(s.particleNum).toBe(0);
    inf.weight = 0;
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    m.sync(300);
    q.write();
    expect(s.particleNum).toBe(1);
  });

  it("keeps the emitter's world rotation and puts the particles at the subject", () => {
    const m = mix<Spot, Emission>(K);
    const s = system({ shape: new ConeEmitter({ radius: 0, angle: 0 }) });
    s.emitter.rotation.x = -Math.PI / 2;
    s.emitter.updateMatrixWorld(true);
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [1, 2, 3] });
    run(1, 100, m, () => q.write());
    const [p] = born(s);
    expect(p?.velocity.y).toBeCloseTo(5);
    expect(p?.position.toArray()).toEqual([1, 2, 3]);
  });

  it('adds the offset to the position', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 10, offset: [0, 0, 3] }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [1, 0, 0] });
    run(1, 100, m, () => q.write());
    expect(born(s).map((p) => p.position.toArray())).toEqual([[1, 0, 3]]);
  });

  it('emits nothing at a rate at or below 0, and builds no debt', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    const neg = m.cue({ patch: hold({ rate: -5 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(10, 100, m, () => q.write());
    expect(s.particleNum).toBe(0);
    neg.weight = 0;
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    m.sync(1100);
    q.write();
    expect(s.particleNum).toBe(1);
  });

  it("does not fire the system's own bursts when it emits", () => {
    const m = mix<Spot, Emission>(K);
    const s = system({
      emissionBursts: [
        { time: 0, count: new ConstantValue(7), cycle: 1, interval: 0.01, probability: 1 },
      ],
    });
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(1, 100, m, () => q.write());
    expect(s.particleNum).toBe(1);
  });

  it('stops a detached subject, and recaptures a system attached again', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 10, speed: 2 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(1, 100, m, () => q.write());
    q.detach(a);
    m.sync(200);
    q.write();
    expect(s.particleNum).toBe(1);
    (s.startSpeed as ConstantValue).value = 8;
    q.attach(a, s, { at: [0, 0, 0] });
    m.sync(300);
    q.write();
    expect(born(s).map((p) => p.startSpeed)).toEqual([10, 16]);
  });

  it('puts the authored values back when `at` throws, and still emits the other subjects', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    m.cue({ patch: hold({ rate: 10, speed: 3 }), subjects: [a, b] });
    const q = drive(m, { kit: K });
    let gone = true;
    q.attach(a, s, {
      at: () => {
        if (gone) throw new Error('gone');
        return [1, 0, 0];
      },
    });
    q.attach(b, s, { at: [0, 2, 0] });
    m.sync(0);
    q.write();
    m.sync(100);
    expect(() => q.write()).toThrow('gone');
    expect((s.startSpeed as ConstantValue).value).toBe(5);
    expect(born(s).map((p) => p.position.y)).toEqual([2]);
    gone = false;
    m.sync(200);
    q.write();
    expect(born(s).filter((p) => p.position.x === 1)).toHaveLength(1);
  });

  it('puts the authored values back when a behavior throws, so a later capture is clean', () => {
    const m = mix<Spot, Emission>(K);
    const s = system();
    const fail = { on: true };
    s.addBehavior(failing(fail));
    m.cue({ patch: hold({ rate: 10, speed: 3 }), subjects: [a, b] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    m.sync(0);
    q.write();
    m.sync(100);
    expect(() => q.write()).toThrow('behavior failed');
    expect((s.startSpeed as ConstantValue).value).toBe(5);
    fail.on = false;
    const q2 = drive(m, { kit: K });
    q2.attach(b, s, { at: [0, 0, 0] });
    m.sync(200);
    q.write();
    q2.write();
    // quarks has already added the particle whose behavior threw, so it is here too.
    expect([...new Set(born(s).map((p) => p.startSpeed))]).toEqual([15]);
    expect((s.startSpeed as ConstantValue).value).toBe(5);
  });

  it('owes for mix time: half at half rate, and nothing for a rebased gap or a seek ahead', () => {
    const m = mix<Spot, Emission>(K, { history: { ms: 120_000, tape } });
    const s = system();
    m.cue({ patch: hold({ rate: 10 }), subjects: [a] });
    const q = drive(m, { kit: K });
    q.attach(a, s, { at: [0, 0, 0] });
    run(10, 100, m, () => q.write());
    expect(s.particleNum).toBe(10);
    m.rate = 0.5;
    for (let t = 1100; t <= 2000; t += 100) {
      m.sync(t);
      q.write();
    }
    expect(s.particleNum).toBe(15);
    m.rate = 1;
    m.rebase();
    m.sync(60_000);
    q.write();
    expect(s.particleNum).toBe(15);
    m.seek(m.now + 5000);
    m.sync(60_100);
    q.write();
    expect(s.particleNum).toBe(16);
  });

  it('refuses a subject attached twice', () => {
    const q = drive(mix<Spot, Emission>(K), { kit: K });
    q.attach(a, system(), { at: [0, 0, 0] });
    expect(() => q.attach(a, system(), { at: [0, 0, 0] })).toThrow(/attached/);
  });
});

it('restores shared authored generators before the next position callback and birth', () => {
  const K = kit<{ speed: number }>({ speed: channels.speed });
  const m = mix<Spot, { speed: number }>(K);
  const q = drive(m, { kit: K });
  const shared = new ConstantValue(5);
  const left = system({ startSpeed: shared });
  const right = system({ startSize: shared });
  m.cue({
    patch: patch(0, () => ({ speed: 3 }), { writes: ['speed'] }),
    subjects: [a],
  });
  q.attach(a, left, { at: [0, 0, 0] });
  q.attach(b, right, { at: () => [shared.value, 0, 0] });
  q.burst(a, 1);
  q.burst(b, 1);
  m.sync(0);
  q.write();
  expect(born(left)[0]?.startSpeed).toBe(15);
  expect(born(right)[0]?.position.x).toBe(5);
  expect(born(right)[0]?.startSize.x).toBe(5);
});

it('does not emit when the position callback drops the emitter', () => {
  const m = mix<unknown, Emission>(K);
  const q = drive(m, { kit: K });
  const s = system();
  const src = q.wire(s);
  const emitter = src.at(() => {
    emitter.drop();
    return [0, 0, 0];
  });
  m.cue({ patch: patch(0, () => ({ speed: 3 }), { writes: ['speed'] }), subjects: [emitter] });
  m.sync(0);
  emitter.burst(1);
  expect(q.write().size).toBe(0);
  expect(s.particleNum).toBe(0);
  expect((s.startSpeed as ConstantValue).value).toBe(5);
});

it('registers tags only while the driver has attachments', () => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K, bursts: 'sparks' });
  expect(drainers(m, 'sparks')).toBeUndefined();
  q.attach(a, system(), { at: [0, 0, 0] });
  expect(drainers(m, 'sparks')?.size).toBe(1);
  q.detach(a);
  expect(drainers(m, 'sparks')).toBeUndefined();
});

it('refuses a nested write without clearing the active emission counts', () => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K });
  q.attach(a, system(), { at: [0, 0, 0] });
  q.attach(b, system(), {
    at: () => {
      expect(() => q.write()).toThrow(/cannot write during another write/);
      return [1, 0, 0];
    },
  });
  q.burst(a, 2);
  q.burst(b, 1);
  m.sync(0);
  expect([...q.write()]).toEqual([
    [a, 2],
    [b, 1],
  ]);
});

it('emits for valid systems when another live capture fails', () => {
  const m = mix<Spot, Emission>(K);
  const q = drive(m, { kit: K, capture: 'write' });
  const bad = system();
  const good = system();
  q.attach(a, bad, { at: [0, 0, 0], rate: 10 });
  q.attach(b, good, { at: [0, 0, 0], rate: 10 });
  m.sync(0);
  bad.startSpeed = bad.startLife;
  m.sync(100);
  expect(() => q.write()).toThrow(/share one generator/);
  expect(good.particleNum).toBe(1);
  expect(q.emitted.get(b)).toBe(1);
});

describe('host code run as a particle is born', () => {
  /** A behavior that calls `fn` as the first particle is born, and never again. */
  const onFirst = (fn: () => void): Behavior => {
    let ran = false;
    return {
      type: 'on-first',
      initialize() {
        if (ran) return;
        ran = true;
        fn();
      },
      update() {},
      frameUpdate() {},
      reset() {},
    } as unknown as Behavior;
  };
  const scaled = { speed: 2, tint: [0.5, 1, 1, 1] } as const;

  /** Two drivers whose systems are one, or two sharing their speed and color generators. */
  const setup = (shared: 'system' | 'generators', capture: 'attach' | 'write' = 'attach') => {
    const m = mix<Spot, Emission>(K);
    m.cue({ patch: hold({ ...scaled, tint: [...scaled.tint] }), subjects: [a] });
    const left = system();
    const right =
      shared === 'system'
        ? left
        : system({ startSpeed: left.startSpeed, startColor: left.startColor });
    const one = drive(m, { kit: K });
    const two = drive(m, { kit: K, capture });
    one.attach(a, left, { at: [1, 0, 0] });
    m.sync(0);
    one.burst(a, 3);
    const outer = () =>
      born(left)
        .filter((p) => p.position.x === 1)
        .map((p) => [p.startSpeed, p.startColor.x]);
    return { m, left, right, one, two, outer };
  };
  const each = [
    ['system', 'attach'],
    ['system', 'write'],
    ['generators', 'attach'],
    ['generators', 'write'],
  ] as const;

  it.each(each)('refuses a write on another driver (one %s, capture at %s)', (shared, capture) => {
    const { left, right, one, two, outer } = setup(shared, capture);
    two.attach(b, right, { at: [2, 0, 0] });
    two.burst(b, 2);
    left.addBehavior(onFirst(() => expect(() => two.write()).toThrow(/emitting particles/)));
    one.write();
    expect(outer()).toEqual(Array(3).fill([10, 0.5]));
    // Refused before anything changed, so its burst is still owed.
    two.write();
    const inner = born(right).filter((p) => p.position.x === 2);
    expect(inner.map((p) => [p.startSpeed, p.startColor.x])).toEqual(Array(2).fill([5, 1]));
  });

  it.each(each)('attaches to the authored values (one %s, capture at %s)', (shared, capture) => {
    const { left, right, one, two, outer } = setup(shared, capture);
    left.addBehavior(onFirst(() => two.attach(b, right, { at: [2, 0, 0] })));
    one.write();
    expect(outer()).toEqual(Array(3).fill([10, 0.5]));
    two.burst(b, 1);
    two.write();
    const inner = born(right).filter((p) => p.position.x === 2);
    expect(inner.map((p) => [p.startSpeed, p.startColor.x])).toEqual([[5, 1]]);
  });

  it.each(['system', 'generators'] as const)(
    'leaves the scaled values to the birth on a detach (one %s)',
    (shared) => {
      const { left, right, one, two, outer } = setup(shared);
      two.attach(b, right, { at: [2, 0, 0] });
      left.addBehavior(onFirst(() => two.detach(b)));
      one.write();
      expect(outer()).toEqual(Array(3).fill([10, 0.5]));
      expect((right.startSpeed as ConstantValue).value).toBe(5);
      expect((right.startColor as ConstantColor).color).toEqual(new Vector4(1, 0.5, 0.25, 1));
    },
  );

  it('takes a write on another driver again after a behavior threw', () => {
    const { left, one, two } = setup('system');
    const fail = { on: true };
    left.addBehavior(failing(fail));
    expect(() => one.write()).toThrow('behavior failed');
    expect(() => two.write()).not.toThrow();
  });
});
