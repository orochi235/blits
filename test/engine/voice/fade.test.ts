import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { part as fadePart } from '../../../src/engine/voice/fade.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import type { FadeOptions } from '../../../src/types/voice.js';
import { glide, motionOf, spring } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Part {
  value: number;
}
interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const one = () => patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
const part = () => ({ value: 1 });

describe('fades', () => {
  it('lets a subject fade out while the whole voice is fading', () => {
    const m = mix<Part, Pose>(K);
    const a = part();
    const b = part();
    const h = m.cue({ patch: one(), subjects: [a, b], loop: true });
    m.sync(0);
    h.fade({ over: 100 });
    h.fade({ subject: a, over: 0 });
    m.sync(50);
    expect(m.probe(a).x).toBe(0);
    expect(m.probe(b).x).toBeCloseTo(0.5);
    m.close();
  });

  it('immediately excludes a subject from the frozen frame before a scheduled start', () => {
    const m = mix<Part, Pose>(K);
    const a = part();
    const b = part();
    const h = m.cue({ patch: one(), start: 500, freeze: 'before' });
    h.fade({ subject: a, over: 0 });
    m.sync(0);
    expect(m.probe(b).x).toBe(1);
    expect(m.probe(a).x).toBe(0);
  });

  it('restores automatic scheduling after reversing a scheduled fade', () => {
    const m = mix<Part, Pose>(K);
    const a = part();
    const h = m.cue({ patch: one(), loop: true, fade: { out: 100 }, anchor: { out: 400 } });
    m.sync(0);
    h.fade({ at: 50, over: 200 });
    m.sync(100);
    h.rise({ over: 0 });
    m.sync(410);
    expect(h.state).toBe('fading');
    expect(m.probe(a).x).toBeCloseTo(0.9);
  });

  it('keeps the weight continuous when reversing a fade during a rise', () => {
    const m = mix<Part, Pose>(K);
    const a = part();
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    h.fade({ over: 100 });
    m.sync(50);
    h.rise({ over: 100 });
    m.sync(60);
    h.fade({ over: 100 });
    m.sync(70);
    const at = m.probe(a).x;
    // The rise had come to 0.6, and stands there under the fade.
    expect(at).toBeCloseTo(0.54);
    h.rise({ over: 100 });
    expect(m.probe(a).x).toBeCloseTo(at);
    m.sync(80);
    expect(m.probe(a).x).toBeCloseTo(1);
  });

  it('makes each subject settle afresh after a fade at rest is reversed', () => {
    const m = mix<Part, Pose>(K, { lanes: false });
    const a = part();
    const b = part();
    const h = m.cue({
      patch: patch<Part, Pose>(1000, (_p, s) => ({ x: s.value }), { writes: ['x'] }),
      loop: true,
    });
    m.sync(0);
    m.probe(a);
    m.probe(b);
    h.fade({ at: 'rest' });
    a.value = 0;
    m.sync(16);
    m.probe(a);
    m.probe(b);
    const voice = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
    expect(voice?.restedCount).toBe(1);
    h.rise({ over: 0 });
    a.value = 1;
    b.value = 0;
    m.sync(32);
    h.fade({ at: 'rest' });
    expect(m.probe(a).x).toBe(1);
    m.probe(b);
    m.sync(48);
    expect(h.state).toBe('fading');
  });

  it('restores a running fade after dropping a subject the patch has never met', () => {
    const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, tape } });
    const a = part();
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    h.fade({ subject: a, over: 100 });
    m.sync(40);
    m.sync(50);
    m.drop(a);
    m.sync(65);
    m.seek(40);
    expect(m.probe(a).x).toBeCloseTo(0.6);
  });

  it('projects a frame as it was first read before a subject was faded out', () => {
    const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, tape } });
    const a = part();
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    m.sync(20);
    expect(m.probe(a).x).toBe(1);
    h.fade({ subject: a, over: 0 });
    m.sync(40);
    expect(m.probe(a).x).toBe(0);
    expect(m.project(20).probe(a).x).toBe(1);
  });

  it('starts a scheduled fade when due even before the pending voice starts', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: one(), loop: true, subjects: [part()], start: 100 });
    m.sync(0);
    h.fade({ at: 50, over: 0 });
    m.sync(50);
    expect(h.state).toBe('done');
  });

  it('isolates projected drops from the earlier stage that carried its poses', () => {
    const earlier = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
    const later = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
    const a = part();
    const b = part();
    earlier.lastPoses.set(b, { pose: { x: 1 }, at: 0, prev: undefined, prevAt: Number.NaN });
    earlier.projecting = true;
    earlier.drop(a);
    later.projecting = true;
    later.lastPoses = earlier.lastPoses;
    later.drop(b);
    expect(later.lastPoses.get(b)).toBeUndefined();
    expect(earlier.lastPoses.get(b)?.pose.x).toBe(1);
  });
});

it.each(['drop', 'fade'] as const)('releases the last patch record on subject %s', (action) => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = part();
  const h = m.cue({
    patch: patch<Part, Pose, { x: number }>(1000, (_p, _s, setting) => ({ x: setting.state.x }), {
      writes: ['x'],
      state: () => ({ x: 1 }),
    }),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  const v = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
  expect(v?.keepOn).toBeDefined();
  expect(v?.setting.state).toEqual({ x: 1 });
  if (action === 'drop') m.drop(a);
  else h.fade({ subject: a, over: 0 });
  expect(v?.subjects.has(a)).toBe(false);
  expect(v?.keepOn).toBeNull();
  expect(v?.setting.state).toBeUndefined();
  m.close();
});

it('does not retain a fade requested for a subject outside the voice’s fixed list', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: one(), subjects: [part()], loop: true });
  const v = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
  m.sync(0);
  h.fade({ subject: part(), over: 100 });
  expect(v?.parts).toBeNull();
  m.sync(120);
  expect(v?.parted).toBeNull();
  m.close();
});

it('keeps the shared spring run when another voice fades an unrelated subject', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const s = spring<Part, Pose>('x', { from: 0, to: 0 });
  const a = part();
  m.cue({ patch: s, subjects: [a] });
  const other = m.cue({ patch: s, subjects: [part()] });
  m.sync(0);
  m.probe(a);
  s.to(a, 10, 0);
  m.sync(60);
  expect(m.probe(a).x).toBeGreaterThan(0);
  const before = s.read(a, 60);
  other.fade({ subject: a, over: 0 });
  expect(s.read(a, 60)).toEqual(before);
  m.close();
});

it('projects zero weight after a jump-start subject fade ends', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 2000, tape }, lanes: false });
  const a = part();
  const h = m.cue({ patch: one(), loop: true, fade: { ease: { steps: 2, jump: 'start' } } });
  m.sync(0);
  m.probe(a);
  m.sync(20);
  h.fade({ subject: a, over: 100 });
  m.sync(80);
  expect(m.project(140).probe(a).x).toBe(0);
  m.close();
});

it('removes a parted subject from a bounded voice’s read index', () => {
  const m = mix<Part, Pose>(K, { lanes: true });
  const a = part();
  m.plot([a], new Float64Array([0, 0]));
  const h = m.cue({
    patch: patch<Part, Pose, number>(1000, (_p, _s, setting) => ({ x: setting.state }), {
      writes: ['x'],
      state: () => 1,
    }),
    loop: true,
    weight: () => 1,
    within: { x: 0, y: 0, r: 4 },
  });
  m.cue({ patch: one(), loop: true });
  m.sync(0);
  expect(m.probe(a).x).toBe(2);
  const v = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
  expect(v?.laned).toBe(false);
  expect(v?.subjects.get(a)).toBeDefined();
  const slot = (m as Mixer<Part, Pose>).chain(a).slot;
  expect(v?.bound?.reads?.has(slot)).toBe(true);
  h.fade({ subject: a, over: 0 });
  m.drop(a);
  expect(v?.bound?.reads?.has(slot)).toBe(false);
  m.close();
});

it('releases the old subject record before notifying a drop’s wake listener', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = part();
  let made = 0;
  m.cue({
    patch: patch<Part, Pose, number>(1000, (_p, _s, setting) => ({ x: setting.state }), {
      writes: ['x'],
      state: () => ++made,
    }),
    loop: true,
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  m.sync(20);
  const heard: number[] = [];
  const off = m.onWake(() => heard.push(m.probe(a).x));
  m.drop(a);
  off();
  expect(heard).toEqual([2]);
  expect(m.probe(a).x).toBe(2);
  m.close();
});

it('keeps a motion run now owned by another mix when dropping from retained history', () => {
  const old = mix<Part, Pose>(K, { history: { ms: 2000, tape } });
  const next = mix<Part, Pose>(K);
  const a = part();
  const s = glide<Part, Pose>('x', { from: 0 });
  const h = old.cue({ patch: s, subjects: [a] });
  old.sync(0);
  old.probe(a);
  h.fade({ over: 0 });
  old.sync(20);
  next.cue({ patch: s, subjects: [a] });
  next.sync(0);
  next.probe(a);
  s.push(a, 100, 0);
  next.sync(20);
  expect(next.probe(a).x).toBeGreaterThan(0);
  const before = s.read(a, 20);
  old.drop(a);
  expect(s.read(a, 20)).toEqual(before);
  old.close();
  next.close();
});

it('retires a backdated fade that already ended before it can rise', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: one(), loop: true });
  m.sync(500);
  h.fade({ at: 300, over: 100 });
  expect(h.state).toBe('done');
  h.rise({ over: 100 });
  expect(h.state).toBe('done');
  m.close();
});

it('immediately restores the frozen state when reversing a manual fade', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const h = m.cue({ patch: one(), freeze: 'after' });
  m.sync(1200);
  expect(h.state).toBe('frozen');
  h.fade({ over: 100 });
  expect(h.state).toBe('fading');
  h.rise({ over: 0 });
  expect(h.state).toBe('frozen');
  expect(m.probe(part()).x).toBe(1);
  m.close();
});

it('waits for the scheduled fade time before the first sync', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: one(), start: 500 });
  h.fade({ at: 250, over: 0 });
  expect(h.state).toBe('pending');
  m.sync(0);
  m.sync(249);
  expect(h.state).toBe('pending');
  m.sync(250);
  expect(h.state).toBe('done');
  m.close();
});

it('refuses deadlines outside fades at rest and timing options on subject fades', () => {
  const m = mix<Part, Pose>(K);
  const a = part();
  const h = m.cue({ patch: one(), loop: true });
  m.sync(0);
  const fade = (opts: unknown) => h.fade(opts as FadeOptions<Part>);
  expect(() => fade({ over: 500, deadline: 100 })).toThrow(/deadline requires at: 'rest'/);
  expect(() => fade({ at: 100, over: 500, deadline: 100 })).toThrow(/deadline requires at: 'rest'/);
  expect(() => fade({ subject: a, over: 50, at: 100 })).toThrow(/subject fade takes neither/);
  expect(() => fade({ subject: a, over: 50, deadline: 100 })).toThrow(/subject fade takes neither/);
  expect(() => fade({ at: 'rest', deadline: 100, over: 50 })).toThrow(/a rest fade takes no over/);
  expect(() => fade({ at: 'rest', over: 0 })).toThrow(/a rest fade takes no over/);
  expect(h.state).toBe('live');
  expect(() => h.fade({ at: 'rest', deadline: 100 })).not.toThrow();
  m.close();
});

it('keeps stateless readback available after a no-op rise', () => {
  const m = mix<Part, Pose>(K);
  const a = part();
  m.sync(0);
  const h = m.cue({ patch: one(), loop: true });
  m.sync(100);
  expect(m.project(50).probe(a).x).toBe(1);
  h.rise();
  expect(m.project(50).probe(a).x).toBe(1);
});

it('remembers that the last subject left a rest fade before the next frame', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape }, lanes: false });
  const a = part();
  m.sync(0);
  const h = m.cue({ patch: one(), loop: true });
  m.probe(a);
  m.sync(20);
  h.fade({ at: 'rest' });
  h.fade({ subject: a, over: 0 });
  m.sync(40);
  expect(h.state).toBe('done');
  m.seek(20);
  expect(h.state).toBe('fading');
  m.sync(60);
  expect(h.state).toBe('done');
});

it('leaves an unfinished child pending when rising at its backward start boundary', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const h = m.cue({ patch: one(), owner, start: 100 });
  h.fade({ over: 1000 });
  owner.seek(200);
  owner.rate = -1;
  m.sync(100);
  h.rise();
  expect(h.state).toBe('pending');
});

it('does not release a real run when a projected part and a motion both have no owner', () => {
  const m = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
  const a = part();
  const p = spring<Part, Pose>('x', { from: 0, to: 5 });
  m.sync(0);
  const h = m.cue({ patch: p });
  m.probe(a);
  const motion = motionOf<Part>(p);
  const v = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>);
  if (motion === undefined || v === null) throw new Error('no motion voice');
  const copy = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
  copy.projecting = true;
  motion.owner = null;
  fadePart(
    copy,
    v.copy(() => undefined),
    a,
    0,
  );
  expect(motion.known(a)).toBeDefined();
});

it.each(['ramp', 'rest'] as const)('starts a sleeping cue already fading at wake (%s)', (kind) => {
  const m = mix<Part, Pose>(K);
  const a = part();
  m.sync(0);
  expect(m.inert).toBe(true);
  let value = 1;
  const p = patch<Part, Pose>(0, () => ({ x: value }), { writes: ['x'] });
  const h = m.cue({ patch: p, loop: true });
  h.fade(kind === 'rest' ? { at: 'rest' } : { over: 200 });
  m.sync(300);
  expect(m.probe(a).x).toBe(1);
  value = 0;
  m.sync(520);
  m.probe(a);
  m.sync(740);
  expect(h.state).toBe('done');
});

it('holds the fade-in at the start of an unprobed subject fade', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = part();
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (_p, _a, s) => ({ x: s.weight }), {
      writes: ['x'],
      velocity: () => ({ x: 0 }),
    }),
    fade: { in: 200 },
  });
  m.sync(50);
  h.fade({ subject: a, over: 200 });
  m.sync(100);
  const early = h.read(a, 100)?.value;
  m.probe(a);
  expect(early).toBeCloseTo(h.weightOf(a), 12);
  expect(early).toBeCloseTo(0.1875, 12);
});

it('completes voice and subject fades at their recorded fractional deadline', () => {
  const m = mix<Part, Pose>(K);
  const a = part();
  const b = part();
  m.sync(0);
  const voice = m.cue({ patch: one(), loop: true, subjects: [a] });
  const subject = m.cue({ patch: one(), loop: true, subjects: [b] });
  m.sync(100);
  voice.fade({ over: 16.1 });
  subject.fade({ subject: b, over: 16.1 });
  m.sync(116.1);
  expect(voice.state).toBe('done');
  expect(m.probe(b).x).toBe(0);
  m.close();
});

it('reads a subject afresh after a projected rise and second rest fade', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 2000, tape } });
  const a = part();
  const b = part();
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(1000, (_u, s) => ({ x: s.value }), { writes: ['x'] }),
    loop: true,
  });
  m.sync(10);
  m.probe(a);
  m.probe(b);
  h.fade({ at: 'rest' });
  a.value = 0;
  m.sync(20);
  m.probe(a);
  m.probe(b);
  m.sync(30);
  h.rise({ over: 0 });
  a.value = 1;
  m.sync(40);
  h.fade({ at: 'rest' });
  m.sync(50);
  expect(m.probe(a).x).toBe(1);
  m.seek(20);
  expect(m.probe(a).x).toBe(0);
  expect(m.probe(b).x).toBe(1);
  expect(m.project(50).probe(a).x).toBe(1);
  m.close();
});

it('lets the last voice reaching a subject release the shared spring', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const s = spring<Part, Pose>('x', { from: 0, to: 0 });
  const a = part();
  const first = m.cue({ patch: s, subjects: [a] });
  const second = m.cue({ patch: s, subjects: [a] });
  m.sync(0);
  m.probe(a);
  s.to(a, 10, 0);
  m.sync(60);
  m.probe(a);
  const before = s.read(a, 60);
  expect(before).toBeDefined();
  second.fade({ subject: a, over: 0 });
  expect(s.read(a, 60)).toEqual(before);
  first.fade({ subject: a, over: 0 });
  expect(s.read(a, 60)).toBeUndefined();
});

it('ignores a subject fade when the target rejects that subject', () => {
  const m = mix<Part, Pose>(K);
  const a = part();
  const h = m.cue({ patch: one(), target: () => false });
  m.sync(0);
  h.fade({ subject: a, over: 0 });
  expect(VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>)?.parted).toBeNull();
});

it('keeps a subject released when an independent mix projects or rewinds', () => {
  const options = { history: { ms: 2000, tape }, lanes: false };
  const a = mix<Part, Pose>(K, options);
  const b = mix<Part, Pose>(K, options);
  const faded = part();
  const stays = part();
  const other = part();
  const patch = spring<Part, Pose>('x', { from: 1, to: 1 });
  b.cue({ patch, subjects: [other] });
  const h = a.cue({ patch, subjects: [faded, stays] });
  const motion = VoiceHandle.voiceOf(h as VoiceHandle<Part, Pose>)?.motion;
  b.sync(0);
  b.probe(other);
  a.sync(0);
  a.probe(faded);
  a.probe(stays);
  for (let t = 10; t <= 100; t += 10) {
    a.sync(t);
    a.probe(stays);
  }
  h.fade({ subject: faded, over: 0 });
  expect(motion?.holds(faded)).toBe(false);
  expect(motion?.released.map((entry) => entry.subject)).toEqual([faded]);
  b.sync(150);
  expect(b.project(0).probe(other).x).toBe(1);
  b.seek(0);
  expect(motion?.holds(faded)).toBe(false);
  expect(motion?.released.map((entry) => entry.subject)).toEqual([faded]);
  a.seek(0);
  expect(a.probe(faded).x).toBe(1);
  expect(motion?.holds(faded)).toBe(true);
});

it('does not carry recovery attenuation into a fade dated before the recovery', () => {
  const m = mix<Part, Pose>(K);
  const a = part();
  m.sync(0);
  const h = m.cue({ patch: one(), loop: true });
  m.sync(100);
  h.fade({ over: 200 });
  m.sync(200);
  h.rise({ over: 1000 });
  m.sync(250);
  h.fade({ at: 50, over: 1000 });
  expect(m.probe(a).x).toBeCloseTo(0.8);
});

it.each([false, true])(
  'finishes a frozen voice crossing its other edge, with middle frame %s',
  (middle) => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({
      patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
      freeze: 'after',
    });
    m.sync(0);
    m.sync(100);
    expect(h.state).toBe('frozen');
    h.rate = -1;
    if (middle) m.sync(150);
    m.sync(250);
    expect(h.state).toBe('done');
  },
);

it('starts a chain of end anchors in the frame that retires a rest fade', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape }, lanes: false });
  const a = part();
  const lead = m.cue({
    name: 'lead settles',
    patch: patch<Part, Pose>(1000, (_p, subject) => ({ x: subject.value }), { writes: ['x'] }),
    subjects: [a],
  });
  m.sync(0);
  m.probe(a);
  lead.fade({ at: 'rest' });
  const follower = m.cue({
    name: 'first follower',
    patch: one(),
    anchor: { start: { of: 'lead settles', mark: 'end' } },
  });
  const last = m.cue({
    patch: one(),
    anchor: { start: { of: 'first follower', mark: 'start' } },
  });
  a.value = 0;
  m.sync(10);
  m.probe(a);
  m.sync(20);
  expect(lead.state).toBe('done');
  expect([follower.state, last.state]).toEqual(['live', 'live']);
});

it.each([false, true])(
  'lands a rest fade’s end across mixes, follower first %s',
  (followerFirst) => {
    const t = transport({ history: { ms: 1000, tape } });
    const first = mix<Part, Pose>(K, { transport: t, lanes: false });
    const second = mix<Part, Pose>(K, { transport: t, lanes: false });
    const [source, target] = followerFirst ? [second, first] : [first, second];
    const a = part();
    const lead = source.cue({
      score: 'rest score',
      name: 'leader',
      patch: patch<Part, Pose>(1000, (_p, subject) => ({ x: subject.value }), { writes: ['x'] }),
      subjects: [a],
    });
    t.sync(0);
    source.probe(a);
    lead.fade({ at: 'rest' });
    const follow = target.cue({
      patch: one(),
      anchor: { start: { of: { score: 'rest score', name: 'leader' }, mark: 'end' } },
    });
    a.value = 0;
    t.sync(10);
    source.probe(a);
    t.sync(20);
    expect(lead.state).toBe('done');
    expect(follow.state).toBe('live');
  },
);

it.each(['fade', 'dated fade', 'mute'])('keeps stateless readback after a no-op %s', (action) => {
  const m = mix<Part, Pose>(K);
  const a = part();
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'] }),
    fade: { out: 500 },
  });
  m.sync(120);
  expect(h.state).toBe('fading');
  expect(m.project(50).probe(a).x).toBe(1);
  if (action === 'mute') m.mute();
  else if (action === 'dated fade') h.fade({ at: 130 });
  else h.fade();
  expect(m.project(50).probe(a).x).toBe(1);
  m.close();
});

it.each([false, true])(
  'keeps a shared motion until the last mix drops its subject (owner first %s)',
  (ownerFirst) => {
    const first = mix<Part, Pose>(K);
    const last = mix<Part, Pose>(K);
    const a = part();
    const s = glide<Part, Pose>('x', { from: 0 });
    for (const m of [first, last]) {
      m.sync(0);
      m.cue({ patch: s, subjects: [a] });
      m.probe(a);
    }
    s.push(a, 100, 0);
    const before = s.read(a, 20);
    expect(before?.value).toBeGreaterThan(0);
    (ownerFirst ? last : first).drop(a);
    expect(s.read(a, 20)).toEqual(before);
    (ownerFirst ? first : last).drop(a);
    expect(motionOf<Part>(s)?.known(a)).toBeUndefined();
    first.close();
    last.close();
  },
);
