import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { VoiceHandle } from '../../../../src/engine/voice/handle.js';
import { slotOf } from '../../../../src/engine/voice/records/chain.js';
import {
  everyoneOf,
  shareFrames,
  shut,
  sighted,
  unshare,
} from '../../../../src/engine/voice/records/everyone.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import type { Handle, MixOptions, VoiceSpec } from '../../../../src/types.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Part {
  id: number;
}
interface Pose {
  x: number;
  tag?: number;
}
const K = kit<Pose>({ x: sum(), tag: last() });
const ramp = () =>
  keys<Part, Pose>(1000, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 10 } },
  ]);
const voiceOf = (h: Handle<Part>) =>
  VoiceHandle.voiceOf(h as unknown as VoiceHandle<Part, Pose>) as Voice<Part, Pose>;

/** A mix with one voice cued from `spec`, synced to 100 with every part probed. */
function played(spec: Partial<VoiceSpec<Part, Pose>> = {}, opts: MixOptions = {}) {
  const m = mix<Part, Pose>(K, { lanes: true, ...opts });
  const parts = Array.from({ length: 40 }, (_, id) => ({ id }));
  const h = m.cue({ patch: ramp(), ...spec });
  m.sync(0);
  m.sync(100);
  for (const p of parts) m.probe(p);
  return { m, parts, h, voice: voiceOf(h) };
}

describe('a voice over every subject', () => {
  it('keeps one record for them all, and counts each subject it was asked about once', () => {
    const { m, parts, voice } = played();
    expect(voice.sharing).toBe(true);
    expect(voice.everyone).not.toBeNull();
    for (const p of parts) expect(voice.subjects.get(p)).toBeUndefined();
    expect(voice.seen).toBe(parts.length);
    m.sync(200);
    for (const p of parts) expect(m.probe(p).x).toBeCloseTo(2);
    expect(voice.seen).toBe(parts.length);
  });

  it('takes a record a subject once it has played shareFrames frames, reading the same', () => {
    // Not keys: a keys voice keeps sharing.
    const spec = {
      patch: patch<Part, Pose>(1000, (ph) => ({ x: 10 * ph }), { writes: ['x'] }),
      loop: true,
    };
    const { m, parts, voice } = played(spec);
    const fresh = played(spec, { lanes: false });
    // `played` synced twice.
    for (let f = 3; f < shareFrames; f++) m.sync(f * 50);
    expect(voice.sharing).toBe(true);
    m.sync(shareFrames * 50);
    expect(voice.sharing).toBe(false);
    fresh.m.sync(shareFrames * 50);
    for (const p of parts) expect(m.probe(p).x).toBe(fresh.m.probe(p).x);
    expect(voice.subjects.get(parts[3] as Part)).toBeDefined();
  });

  it('keeps a record a subject where a subject can differ', () => {
    const own = (spec: Partial<VoiceSpec<Part, Pose>>, opts?: MixOptions) => {
      const { parts, voice } = played(spec, opts);
      expect(voice.sharing).toBe(false);
      expect(voice.everyone).toBeNull();
      expect(voice.subjects.get(parts[3] as Part)).toBeDefined();
    };
    own({ stagger: (p) => p.id });
    own({ target: (p) => p.id % 2 === 0 || p.id === 3 });
    own({ freeze: 'both' });
    own({ from: 'current' });
    own({ role: 'a' });
    own({ weight: (p) => (p.id === 3 ? 1 : 0.5) });
    own({}, { lanes: false });
    own({}, { history: { ms: 1000 } });
    own({
      patch: patch<Part, Pose>(1000, () => ({ tag: 1 }), { writes: ['tag'] }),
    });
    own({
      patch: patch<Part, Pose, { n: number }>(1000, (_phase, _part, s) => ({ x: s.state.n }), {
        writes: ['x'],
        state: () => ({ n: 1 }),
      }),
    });
  });

  it('goes back to a record a subject when one subject fades out of it, with the weight it gave each', () => {
    const { m, parts, h, voice } = played({ weight: 0.5 });
    const before = parts.map((p) => h.weightOf(p));
    expect(before.every((w) => w === 0.5)).toBe(true);
    h.fade({ subject: parts[0] as Part, over: 0 });
    expect(voice.sharing).toBe(false);
    expect(voice.everyone).toBeNull();
    expect(parts.map((p) => h.weightOf(p)).slice(1)).toEqual(before.slice(1));
    m.sync(200);
    for (const p of parts) m.probe(p);
    expect(voice.subjects.get(parts[1] as Part)).toBeDefined();
    expect(voice.seen).toBe(parts.length - 1);
    expect(m.probe(parts[0] as Part).x).toBe(0);
    expect(m.probe(parts[1] as Part).x).toBeCloseTo(1);
  });

  it('goes back when it fades at rest, and waits for every subject it was asked about', () => {
    const { m, parts, h, voice } = played();
    h.fade({ at: 'rest', deadline: 5000 });
    expect(voice.sharing).toBe(false);
    expect(voice.seen).toBe(parts.length);
    m.sync(200);
    m.probe(parts[0] as Part);
    expect(voice.seen).toBe(parts.length);
    expect(voice.state).toBe('fading');
  });

  it('forgets a dropped subject, and counts it again when it comes back', () => {
    const { m, parts, voice } = played();
    m.drop(parts[0] as Part);
    m.sync(200);
    expect(m.probe(parts[0] as Part).x).toBeCloseTo(2);
    expect(voice.seen).toBe(parts.length);
  });

  it('gives a patch that starts keeping state the record it was called on', () => {
    const owner = {};
    const m = mix<Part, Pose>(K, { lanes: true });
    const parts = Array.from({ length: 4 }, (_, id) => ({ id }));
    const h = m.cue({
      patch: patch<Part, Pose>(
        1000,
        (phase, _part, setting) => {
          if (phase < 0.5) return { x: 0 };
          const kept = setting.keep(owner, () => ({ n: 0 }));
          kept.n++;
          return { x: kept.n };
        },
        { writes: ['x'] },
      ),
    });
    const voice = voiceOf(h);
    m.sync(0);
    m.sync(100);
    for (const p of parts) m.probe(p);
    expect(voice.sharing).toBe(true);
    for (const t of [600, 700, 800]) {
      m.sync(t);
      expect(parts.map((p) => m.probe(p).x)).toEqual(parts.map(() => (t - 500) / 100));
    }
    expect(voice.sharing).toBe(false);
    for (const p of parts) expect(voice.subjects.get(p)?.kept?.get(owner)).toEqual({ n: 3 });
  });

  it('calls its patch once a frame for a subject, however its probes fall among other subjects', () => {
    for (const lanes of [true, false]) {
      const calls = new Map<number, number>();
      const m = mix<Part, Pose>(K, { lanes });
      const parts = Array.from({ length: 5 }, (_, id) => ({ id }));
      const h = m.cue({
        patch: patch<Part, Pose>(
          1000,
          (_phase, p) => {
            calls.set(p.id, (calls.get(p.id) ?? 0) + 1);
            return { x: p.id };
          },
          { writes: ['x'] },
        ),
      });
      expect(voiceOf(h).sharing).toBe(lanes);
      for (const t of [0, 16, 32, 48]) {
        calls.clear();
        m.sync(t);
        for (const p of parts) m.probe(p);
        for (const p of [...parts].reverse()) expect(m.probe(p).x).toBe(p.id);
        m.atRest(parts[2] as Part);
        expect([...calls.values()], `lanes ${lanes} t=${t}`).toEqual(parts.map(() => 1));
      }
    }
  });

  it('is read ahead from a copy of its one record, and stays as it was', () => {
    const { m, parts, voice } = played();
    const ahead = m.project(300);
    expect(parts.map((p) => ahead.probe(p).x)).toEqual(parts.map(() => 3));
    expect(ahead.assess(parts[0] as Part).x).toBe('exact');
    // A subject the live mix has never probed reads as the voice gives every subject.
    expect(ahead.probe({ id: 99 }).x).toBe(3);
    expect(voice.sharing).toBe(true);
    for (const p of parts) expect(voice.subjects.get(p)).toBeUndefined();
    m.sync(300);
    expect(parts.map((p) => m.probe(p).x)).toEqual(parts.map(() => 3));
  });

  it('keeps the previous gap when a shared patch is touched at the same time', () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    const a = { id: 1 };
    const b = { id: 2 };
    const h = m.cue({
      patch: patch<Part, Pose>(1000, (_p, _s, setting) => ({ x: setting.dt }), { writes: ['x'] }),
    });
    m.sync(0);
    m.sync(100);
    m.probe(a);
    m.sync(120);
    expect(m.probe(a).x).toBe(20);
    m.probe(b);
    m.touch(a);
    expect(m.probe(a).x).toBe(20);
    expect(voiceOf(h).sharing).toBe(true);
  });

  it('projects each shared subject with its own clock', () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    const a = { id: 1 };
    const b = { id: 2 };
    m.cue({
      patch: patch<Part, Pose>(1000, (_p, _s, setting) => ({ x: setting.dt }), { writes: ['x'] }),
    });
    m.sync(0);
    m.sync(100);
    m.probe(a);
    m.sync(120);
    expect(m.probe(a).x).toBe(20);
    expect(m.project(120).probe(a).x).toBe(20);
    const ahead = m.project(150);
    expect(ahead.probe(a).x).toBe(30);
    expect(ahead.probe(b).x).toBe(150);
  });

  it('invalidates the inherited delta when touch follows unsharing', () => {
    const host = { value: 1 };
    const m = mix<Part, Pose, typeof host>(K, { lanes: true, host });
    const a = { id: 1 };
    const b = { id: 2 };
    const h = m.cue({
      patch: patch<Part, Pose, void, typeof host>(
        1000,
        (_p, _s, setting) => ({ x: setting.host.value }),
        { writes: ['x'], reads: ['value'] },
      ),
    });
    m.sync(0);
    expect(m.probe(a).x).toBe(1);
    m.probe(b);
    expect(voiceOf(h).sharing).toBe(true);
    h.fade({ subject: b, over: 0 });
    host.value = 2;
    m.touch(a);
    expect(m.probe(a).x).toBe(2);
  });

  it('promotes the shared record when a lane keeps state before chain sight', () => {
    const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
    const a = { id: 1 };
    const owner = {};
    m.sync(0);
    m.probe(a);
    const h = m.cue({ patch: ramp() });
    const voice = voiceOf(h);
    const shared = everyoneOf(m, voice);
    expect(shared).not.toBeNull();
    if (shared === null) return;
    shared.kept = new Map([[owner, { n: 1 }]]);
    expect(voice.seen).toBe(0);
    unshare(m, voice, true, a);
    expect(voice.subjects.get(a)).toBe(shared);
    expect(voice.seen).toBe(1);
  });

  it('reads a subject again after touch(subject)', () => {
    let k = 1;
    const m = mix<Part, Pose>(K, { lanes: true });
    const [a, b] = [{ id: 0 }, { id: 1 }];
    m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: k }), { writes: ['x'] }) });
    m.sync(0);
    m.sync(100);
    expect([m.probe(a).x, m.probe(b).x]).toEqual([1, 1]);
    k = 2;
    m.touch(a);
    expect(m.probe(a).x).toBe(2);
  });

  it('hands the frame gap as dt on the frame after it takes a record a subject', () => {
    const turns = {
      fade: (h: Handle<Part>, parts: Part[]) => h.fade({ subject: parts[3] as Part, over: 1000 }),
      rest: (h: Handle<Part>) => h.fade({ at: 'rest' }),
      keep: () => {},
    };
    for (const [how, turn] of Object.entries(turns)) {
      const m = mix<Part, Pose>(K, { lanes: true });
      const parts = Array.from({ length: 4 }, (_, id) => ({ id }));
      const dts: number[] = [];
      let f = 0;
      m.sync(1000);
      const h = m.cue({
        patch: patch<Part, Pose>(
          1000,
          (_ph, p, s) => {
            if (how === 'keep' && f === 4 && p.id === 2) s.keep(p, () => 0);
            if (p.id === 1) dts.push(s.dt);
            return { x: 1 };
          },
          { writes: ['x'] },
        ),
        loop: true,
      });
      for (f = 1; f < 8; f++) {
        m.sync(1000 + f * 50);
        if (f === 4) expect(voiceOf(h).sharing).toBe(true);
        for (const p of parts) m.probe(p);
        if (f === 4) turn(h, parts);
      }
      expect(voiceOf(h).sharing, how).toBe(false);
      expect(dts, how).toEqual([50, 50, 50, 50, 50, 50, 50]);
    }
  });
});

it('reports the weight a voice that stopped sharing gave a subject before its next read', () => {
  const weights = (lanes: boolean) => {
    const m = mix<Part, Pose>(K, { lanes });
    const a = { id: 0 };
    const b = { id: 1 };
    m.sync(0);
    const h = m.cue({ patch: patch(400, () => ({ x: 1 }), { writes: ['x'] }), fade: { in: 200 } });
    // A stateful voice on the same channel keeps the channel, and so the voice, off lanes.
    m.cue({
      patch: patch<Part, Pose, { n: number }>(0, () => ({ x: 0 }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (s) => {
          s.n++;
        },
      }),
    });
    m.sync(100);
    m.probe(a);
    m.sync(120);
    h.fade({ subject: b, over: 0 });
    return h.weightOf(a);
  };
  expect(weights(true)).toBe(weights(false));
  expect(weights(true)).toBeGreaterThan(0);
});

it('reopens a shared patch sample after an atRest of another subject', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 0 };
  const b = { id: 1 };
  let nested = false;
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose>(
      1000,
      (_phase, subject, setting) => {
        const gap = setting.dt;
        if (nested && subject === a) m.atRest(b);
        return { x: gap };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(70);
  m.probe(a);
  m.sync(90);
  m.probe(b);
  m.sync(100);
  nested = true;
  expect(m.probe(a).x).toBe(30);
  nested = false;
  m.touch(a);
  expect(m.probe(a).x).toBe(30);
});

it('preserves a lane sample when its subject gets a record before a direct probe', () => {
  const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
  const parts = Array.from({ length: 24 }, (_, id) => ({ id }));
  const a = parts[0] as Part;
  const b = parts[1] as Part;
  m.sync(0);
  for (const subject of parts) m.probe(subject);
  let bReads = 0;
  const h = m.cue({
    patch: patch<Part, Pose>(
      1000,
      (_phase, subject) => {
        if (subject === b) bReads++;
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(16);
  expect(m.probe(a).x).toBe(1);
  const voice = voiceOf(h);
  expect(voice.sharing).toBe(true);
  expect(voice.laned).toBe(true);
  expect(bReads).toBe(0);
  const slot = slotOf(m, b);
  const lane = m.lanes?.byId.get(voice.id);
  const rec = voice.everyone;
  if (lane === undefined || rec === null) throw new Error('expected a shared lane');
  expect(sighted(voice, slot)).toBe(false);

  // Seed the state a fill that visits every numbered subject can leave before B's chain refreshes.
  lane.add(slot, rec);
  shut(
    voice,
    { ...rec, probed: 16, stepped: 0, delta: { x: 1 }, deltaWeight: 1 },
    slot,
    m.lanes?.cap ?? 0,
  );

  h.fade({ subject: a, over: 0 });
  expect(voice.subjects.get(b)?.probed).toBe(16);
  expect(m.probe(b).x).toBe(1);
  expect(bReads).toBe(0);
});

it.each([undefined, 'r'])(
  'refreshes the outer chain when a nested probe makes a sharer stateful (role %s)',
  (role) => {
    type Result = { x: number };
    const a = { id: 1 };
    const b = { id: 2 };
    const custom = {
      rest: 0,
      merge: (a: number, b: number) => a + b,
      scale: (a: number, w: number) => a * w,
      lerp: (a: number, b: number, u: number) => a + (b - a) * u,
    };
    const m = mix<{ id: number }, Result>(kit({ x: custom }), { lanes: true });
    m.sync(0);
    m.cue({
      subjects: [a],
      ...(role === undefined ? {} : { role }),
      patch: patch<{ id: number }, Result>(
        1000,
        () => {
          expect(m.probe(b).x).toBe(2);
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
    });
    m.cue({
      patch: patch<{ id: number }, Result>(
        1000,
        (_p, who, s) => {
          if (who === b) s.keep(b, () => 0);
          return { x: 2 };
        },
        { writes: ['x'] },
      ),
    });
    expect(m.probe(a).x).toBe(3);
  },
);

it('keeps a role band on when a nested probe replaces the chain head', () => {
  type Result = { x: number; tag?: number };
  const a = { id: 1 };
  const b = { id: 2 };
  const m = mix<Part, Result>(kit<Result>({ x: sum(), tag: last() }), {
    lanes: true,
    band: { on: 0.6, off: 0.4 },
  });
  let nested = false;
  let weight = 0.7;
  m.sync(0);
  m.cue({
    patch: patch<Part, Result>(
      1000,
      (_p, subject, setting) => {
        if (subject === b) setting.keep(b, () => 0);
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.cue({
    role: 'r',
    subjects: [a],
    weight: () => weight,
    patch: patch<Part, Result>(
      1000,
      () => {
        if (nested) m.probe(b);
        return { tag: 1 };
      },
      { writes: ['tag'] },
    ),
  });
  expect(m.probe(a).tag).toBe(1);
  nested = true;
  weight = 0.5;
  m.sync(16);
  expect(m.probe(a).tag).toBe(1);
});
