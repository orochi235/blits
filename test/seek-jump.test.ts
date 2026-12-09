import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { jumpFrom } from '../src/engine/time/transport/stamps.js';
import { type Transport, transport } from '../src/engine/time/transport/transport.js';
import type { TransportOptions, VoiceSpec } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const up = patch<string, Pose>(1000, (ph) => ({ x: 1 + ph }), { writes: ['x'] });

const made = (seek: TransportOptions['seek'] = 'jump') => {
  const t = transport({ history: { ms: Number.POSITIVE_INFINITY, tape }, seek });
  const m = mix<string, Pose>(K, { transport: t, name: 'jumped' });
  t.sync(0);
  t.rebase();
  return { t, m };
};
const named = (t: ReturnType<typeof made>['t']) =>
  t.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY).map((m) => m.name);

describe('a seek ahead that jumped, then a seek back', () => {
  it('leaves a ramp made past the jump ahead of a later seek short of it', () => {
    const { t } = made();
    t.ramp(0, 0);
    t.seek(1e15);
    t.ramp(2, 1000);
    t.seek(0);
    t.ramp(0, 0);
    t.seek(100);
    t.sync(0);
    t.sync(100);
    expect(t.ramping).toBeNull();
    expect(t.now).toBe(100);
  });

  it('leaves a mark announced past the jump unannounced at a seek short of it', () => {
    const { t } = made();
    t.seek(1e15);
    t.announce('late', { score: 's' });
    t.seek(0);
    t.seek(100);
    expect(named(t)).toEqual([]);
  });

  it('plays on by mix time from short of the jump, at the rate the host gave it', () => {
    const { t } = made();
    t.seek(1e15);
    t.announce('late', { score: 's' });
    t.seek(0);
    t.seek(100);
    // The first sync after `made`'s rebase counts no time.
    t.sync(16);
    t.sync(32);
    expect(t.now).toBe(116);
    expect(named(t)).toEqual([]);
    t.seek(1e15 + 10);
    expect(named(t)).toEqual(['late']);
  });

  it('plays the jump again where it was made when the host plays on from before it', () => {
    const { t } = made('play');
    t.sync(16);
    t.sync(32);
    t.rate = 0;
    t.seek(5000);
    t.announce('there', { score: 's' });
    t.sync(48);
    t.seek(8);
    expect(t.rate).toBe(1);
    t.sync(64);
    t.sync(80);
    expect(t.now).toBeGreaterThanOrEqual(5000);
    expect(named(t)).toEqual(['there']);
  });

  it('leaves a cue past the jump out of a read ahead short of it, and in one past it', () => {
    const { t, m } = made();
    t.seek(1e15);
    m.cue({ patch: up, subjects: ['a'] });
    t.seek(0);
    expect(m.project(100).probe('a').x).toBe(0);
    expect(m.project(1e15 + 500).probe('a').x).toBeCloseTo(1.5, 9);
  });
});

describe('a jump seek ahead after a seek back, with no earlier jump', () => {
  it('plays a call recorded on the way', () => {
    const { t } = made();
    for (let at = 0; at <= 500; at += 50) t.sync(at);
    t.announce('mid', { score: 's' });
    for (let at = 550; at <= 1000; at += 50) t.sync(at);
    t.seek(0);
    t.seek(100);
    t.seek(550);
    expect(named(t)).toEqual(['mid']);
  });
});

describe('a drive that ends on a jump the tape played again', () => {
  it('stands still at a sync with the same timestamp', () => {
    const { t } = made();
    t.ramp(1, 0);
    t.seek(10);
    t.seek(0.00042389122694430593);
    t.ramp(1, 0);
    t.seek(0.003);
    t.seek(10);
    t.sync(1000);
    expect(t.now).toBe(10);
    t.sync(1000);
    expect(t.now).toBe(10);
  });
});

describe('a drive that ends while a taped ramp is under way', () => {
  it('leaves the rate the drive ended at, with no ramp', () => {
    const { t } = made();
    t.ramp(1, 0);
    t.ramp(0, 333.3);
    t.ramp(-1, 0);
    t.ramp(1, 0);
    t.sync(0);
    expect(t.ramping).toBeNull();
    expect(t.rate).toBe(1);
    t.sync(1e7);
    expect(t.now).toBe(1e7);
  });
});

describe('a read ahead across a jump the tape holds', () => {
  const drift = () =>
    patch<string, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
      writes: ['x'],
      state: () => ({ x: 0 }),
      step: (s, dt) => {
        s.x += (50 - s.x) * Math.min(1, dt / 200);
      },
    });
  const cases: Record<string, () => Omit<VoiceSpec<string, Pose>, 'start'>> = {
    'a voice that steps': () => ({ patch: drift() }),
    'one sought in and looping on a step of its own': () => ({
      patch: drift(),
      seek: 130,
      loop: true,
      stepMs: 12,
    }),
    'a staggered one': () => ({ patch: drift(), stagger: () => 30 }),
    'one that does not step': () => ({ patch: up }),
  };
  for (const [name, spec] of Object.entries(cases))
    it(`starts ${name}, waiting on a host-time start, where play did`, () => {
      const t = transport({ history: { ms: 1e9, every: 50, tape }, seek: 'jump' });
      const m = mix<string, Pose>(K, { transport: t, name: 'jumped', stepMs: 4 });
      t.sync(0);
      m.cue({ ...spec(), start: m.timestamp + 100 });
      const now: number[] = [];
      const seen: number[] = [];
      for (let f = 0; f <= 12; f++) {
        // Mix time jumps past the start's host time before host time reaches it.
        if (f === 3) t.seek(t.now + 250);
        t.sync(f * 16);
        now.push(t.now);
        seen.push(m.probe('a').x);
      }
      t.seek(now[2] as number);
      const read = now.slice(3).map((n) => t.project(n).of(m).probe('a').x);
      expect(read).toEqual(seen.slice(3));
    });
});

it('preserves the held step when a jump reaches a host precision boundary', () => {
  const t = transport({ history: { ms: 1000, tape }, seek: 'jump' }) as Transport;
  const before = 2 ** 43 - 2 ** -10;
  t.sync(before);
  t.rate = 0;
  t.seek(before + 100);
  expect(t.u).toBe(2 ** 43);
  const recorded = t.tape;
  if (recorded === undefined) throw new Error('missing tape');
  const i = recorded.undoDepth() - 1;
  const k = recorded.timestampAt(i);
  if (k === undefined) throw new Error('missing jump');
  const s = t.stamps.of(recorded.timestampAt(i - 1) ?? -Infinity, k, recorded.idAt?.(i));
  expect(s.jump).toBe(true);
  expect(s.held).toBe(2 ** -10);
  expect(jumpFrom(s)).toBe(before);
});

it('replays a jump at its exact sub-millisecond host timestamp', () => {
  const t = transport({ history: { ms: 1000, tape }, seek: 'jump' }) as Transport;
  t.sync(0);
  const frame = t.seq;
  t.sync(0.0001);
  t.seek(10);
  t.seek({ frame });
  t.sync(0.0002);
  expect(t.now).toBe(10);
});
