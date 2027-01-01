import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import type { Handle } from '../../../src/types.js';
import { glide, motionOf, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  y: number;
  p: number[];
}
const K = kit<Pose>({ x: sum(), y: sum(), p: vec(2, sum()) });
interface Part {
  id: string;
}

const flung = (velocity: number) =>
  spring<Part, Pose>('x', { from: 0, to: 100, velocity, stiffness: 120, damping: 8 });

/** Syncs to `t` and reads each subject, as a host's frame does. */
const frame = (m: { sync(t: number): void; probe(s: Part): unknown }, t: number, ...at: Part[]) => {
  m.sync(t);
  for (const s of at) m.probe(s);
};

/** The velocity a handle's spring has on `a` at voice time `at`, or at the latest frame. */
const speed = (h: Handle<Part>, a: Part, at?: number) => h.read(a, at)?.velocity as number;

describe('replaces', () => {
  it('starts on each subject at the velocity of the voice it replaces, which leaves at the cue', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    frame(m, 32, a);
    const had = speed(old, a);
    expect(Math.abs(had)).toBeGreaterThan(1);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      tags: ['k'],
      replaces: 'k',
    });
    expect(old.state).toBe('done');
    frame(m, 48, a);
    expect(speed(next, a, 0)).toBeCloseTo(had, 9);
  });

  it('rejects a replacement with a future start before the first sync', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    expect(() => m.cue({ patch: flung(0), subjects: [a], replaces: 'k', start: 500 })).toThrow(
      /starts at its cue/,
    );
    expect(old.state).not.toBe('done');
  });

  it('forgets the lent velocity when a replacement drops its subject', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    const next = m.cue({ patch: flung(0), subjects: [a], replaces: 'k' });
    frame(m, 16, a);
    expect(speed(next, a, 0)).toBeCloseTo(400);
    m.drop(a);
    frame(m, 32, a);
    expect(speed(next, a, 0)).toBe(0);
  });

  it('does not seed live motion runs or lent velocities while replaying a replacement', () => {
    const m = mix<Part, Pose>(K, { lanes: false }) as Mixer<Part, Pose>;
    const a = { id: 'a' };
    const old = flung(400);
    const next = flung(0);
    m.sync(0);
    m.projecting = true;
    m.cue({ patch: old, subjects: [a], tags: ['k'] });
    m.cue({ patch: next, subjects: [a], replaces: 'k' });
    expect(motionOf<Part>(old)?.known(a)).toBeUndefined();
    expect(motionOf<Part>(next)?.freshRun(a, false).stretches[0]?.v0).toEqual([0]);
  });

  it('sums the velocities of every voice it replaces, added to its own', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const one = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    const two = m.cue({ patch: flung(-150), subjects: [a], tags: ['k'] });
    const other = m.cue({ patch: flung(90), subjects: [a], tags: ['j'] });
    frame(m, 0, a);
    frame(m, 20, a);
    const had = speed(one, a) + speed(two, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0, velocity: 7 }),
      subjects: [a],
      replaces: 'k',
    });
    expect([one.state, two.state, other.state]).toEqual(['done', 'done', 'live']);
    frame(m, 36, a);
    expect(speed(next, a, 0)).toBeCloseTo(had + 7, 9);
  });

  it('adds a vec channel axis by axis', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const fling = (v: number[]) =>
      spring<Part, Pose, number[]>('p', { from: [0, 0], to: [50, -50], velocity: v });
    const one = m.cue({ patch: fling([300, 10]), subjects: [a], tags: ['k'] });
    const two = m.cue({ patch: fling([-20, 200]), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    const v1 = one.read(a)?.velocity as number[];
    const v2 = two.read(a)?.velocity as number[];
    const next = m.cue({
      patch: spring<Part, Pose, number[]>('p', { from: [0, 0], to: [0, 0] }),
      subjects: [a],
      replaces: 'k',
    });
    frame(m, 32, a);
    const got = next.read(a, 0)?.velocity as number[];
    expect(got[0]).toBeCloseTo((v1[0] as number) + (v2[0] as number), 9);
    expect(got[1]).toBeCloseTo((v1[1] as number) + (v2[1] as number), 9);
  });

  it('takes a glide, which carries on at the speed it took', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(500), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    const had = speed(old, a);
    const next = m.cue({
      patch: glide<Part, Pose>('x', { from: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    frame(m, 32, a);
    expect(speed(next, a, 0)).toBeCloseTo(had, 9);
  });

  it('takes out a tagged voice that is no motion, or writes another channel, and adds nothing for it', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const ramp = keys<Part, Pose>(
      1000,
      [
        { at: 0, delta: { x: 0 } },
        { at: 1, delta: { x: 100 } },
      ],
      { ease: 'linear' },
    );
    const keyed = m.cue({ patch: ramp, subjects: [a], tags: ['k'] });
    const sideways = m.cue({
      patch: spring<Part, Pose>('y', { from: 0, to: 100, velocity: 300 }),
      subjects: [a],
      tags: ['k'],
    });
    frame(m, 0, a);
    frame(m, 16, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    expect([keyed.state, sideways.state]).toEqual(['done', 'done']);
    frame(m, 32, a);
    expect(speed(next, a, 0)).toBe(0);
  });

  it('takes only its own subjects out of a voice reaching others, which plays on for them', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const b = { id: 'b' };
    const old = m.cue({ patch: flung(400), subjects: [a, b], tags: ['k'] });
    frame(m, 0, a, b);
    frame(m, 16, a, b);
    const had = speed(old, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    expect(old.state).toBe('live');
    frame(m, 32, a, b);
    expect(speed(next, a, 0)).toBeCloseTo(had, 9);
    expect(old.weightOf(a)).toBe(0);
    m.probe(b);
    expect(old.weightOf(b)).toBe(1);
    expect(m.probe(a).x).toBe(next.read(a)?.value);
  });

  it('holds a staggered subject back at the velocity read at the cue, the replaced voice gone at once', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 16, a);
    const had = speed(old, a);
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      stagger: () => 50,
      replaces: 'k',
    });
    expect(old.state).toBe('done');
    frame(m, 40, a);
    expect(speed(next, a)).toBeUndefined();
    frame(m, 100, a);
    expect(speed(next, a, 0)).toBeCloseTo(had, 9);
  });

  it('passes borrowed starting velocity through successive replacing voices in an arc', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 32, a);
    const had = speed(old, a);
    const next = () => ({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      tags: ['k'],
      replaces: 'k',
      duration: 100,
    });
    const [first, second] = [next(), next()];
    m.arc({ enter: [first, second] });
    expect(old.state).toBe('done');
    expect(motionOf<Part>(first.patch)?.loanFor(a)?.velocity[0]).toBeCloseTo(had, 9);
    expect(motionOf<Part>(second.patch)?.loanFor(a)?.velocity[0]).toBeCloseTo(had, 9);
    // The arc and its second voice.
    expect(m.voices().length).toBe(2);
  });

  it('plays the same after a seek back before its cue and forward again', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    const a = { id: 'a' };
    m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    for (const t of [0, 16, 32]) {
      m.sync(t);
      m.probe(a);
    }
    m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      tags: ['k'],
      replaces: 'k',
    });
    for (const t of [48, 64, 80]) {
      m.sync(t);
      m.probe(a);
    }
    const played = m.probe(a).x;
    m.seek(16);
    expect(m.voices('k')).toHaveLength(1);
    expect(m.project(80).probe(a).x).toBe(played);
    m.seek(80);
    expect(m.probe(a).x).toBe(played);
    expect(m.voices('k')).toHaveLength(1);
  });

  it('cued before the first sync, takes the voices out at the velocity they start at', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    expect(old.state).toBe('done');
    frame(m, 0, a);
    expect(speed(next, a, 0)).toBeCloseTo(400, 9);
  });

  it('cued in the moment a voice is, before any frame plays it, takes the velocity it starts at', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    const first = m.cue({ patch: flung(300), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 32, a);
    const had = speed(first, a);
    const second = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 50, velocity: 40 }),
      subjects: [a],
      tags: ['k'],
      replaces: 'k',
    });
    const third = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    expect([first.state, second.state]).toEqual(['done', 'done']);
    frame(m, 48, a);
    expect(speed(third, a, 0)).toBeCloseTo(had + 40, 9);
  });

  it('takes nothing from a voice cued in the same moment whose stagger has not reached the subject', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    m.cue({ patch: flung(300), subjects: [a], tags: ['k'], stagger: () => 50 });
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      subjects: [a],
      replaces: 'k',
    });
    frame(m, 0, a);
    expect(speed(next, a, 0)).toBe(0);
  });

  it('refuses a patch that starts at no velocity, a voice naming no subjects, one starting later, and a blend', () => {
    const m = mix<Part, Pose>(K);
    const a = { id: 'a' };
    frame(m, 0, a);
    const still = spring<Part, Pose>('x', { from: 0, to: 0 });
    expect(() =>
      m.cue({
        patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100 }),
        subjects: [a],
        replaces: 'k',
      }),
    ).toThrow(/spring or a glide/);
    expect(() =>
      m.cue({
        patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 0 } }]),
        subjects: [a],
        replaces: 'k',
      }),
    ).toThrow(/spring or a glide/);
    expect(() => m.cue({ patch: still, replaces: 'k' })).toThrow(/names its subjects/);
    expect(() => m.cue({ patch: still, subjects: [a], start: 500, replaces: 'k' })).toThrow(
      /starts at its cue/,
    );
    // @ts-expect-error A blend cannot replace other voices.
    expect(() => m.blend([still], () => 0, { subjects: [a], replaces: 'k' })).toThrow(/blend/);
    const met = spring<Part, Pose>('x', { from: 0, to: 0 });
    met.push(a, 10, 0);
    expect(() => m.cue({ patch: met, subjects: [a], replaces: 'k' })).toThrow(/afresh/);
  });
});

it('replaces under a backward owner cued in the same frame, where its voice starts at its cue', () => {
  const a = { id: 'a' };
  const cued = (seek?: number) => {
    const m = mix<Part, Pose>(K);
    const first = m.cue({ patch: flung(300), subjects: [a], tags: ['k'] });
    frame(m, 0, a);
    frame(m, 32, a);
    const owner = m.owns({ rate: -1, ...(seek === undefined ? {} : { seek }) });
    const next = () =>
      m.cue({
        patch: glide<Part, Pose>('x', { from: 0 }),
        subjects: [a],
        owner,
        start: seek ?? 0,
        replaces: 'k',
      });
    return { first, next };
  };
  const { first, next } = cued();
  expect(next().state).toBe('live');
  expect(first.state).toBe('done');
  // At its very start on a clock running back past it, it waits.
  for (const seek of [0, 100]) {
    const sought = cued(seek);
    expect(sought.next).toThrow(/starts at its cue/);
    expect(sought.first.state).toBe('live');
  }
});

it('takes a replacement in an arc cued under such an owner, its clock past the part’s start', () => {
  const a = { id: 'a' };
  const m = mix<Part, Pose>(K);
  const first = m.cue({ patch: flung(300), subjects: [a], tags: ['k'] });
  frame(m, 0, a);
  frame(m, 32, a);
  const owner = m.owns({ rate: -1 });
  m.arc({
    owner,
    seek: 10,
    enter: {
      patch: glide<Part, Pose>('x', { from: 0 }),
      subjects: [a],
      replaces: 'k',
      duration: 50,
    },
  });
  expect(first.state).toBe('done');
});

it.each(['before the first sync', 'while paused'])('refuses a future replacement %s', (when) => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  if (when === 'while paused') {
    m.sync(0);
    m.rate = 0;
  }
  const previous = m.cue({
    patch: spring<Part, Pose>('x', { from: 0, to: 1 }),
    subjects: [a],
    tags: ['previous'],
  });
  expect(() =>
    m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 2 }),
      subjects: [a],
      replaces: 'previous',
      start: 500,
    }),
  ).toThrow(/starts at its cue/);
  expect(previous.state).not.toBe('done');
});

it('takes each voice target at cue when callers reuse the spec', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const spec = {
    patch: keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]),
    target: (part: Part) => part.id.startsWith('a'),
  };
  m.cue(spec);
  expect(m.probe({ id: 'a-1' }).x).toBe(1);
  spec.target = (part) => part.id.startsWith('b');
  m.cue(spec);
  expect(m.probe({ id: 'a-2' }).x).toBe(1);
  expect(m.probe({ id: 'b' }).x).toBe(1);
});

it('replaces only the explicit subject and keeps the undefined subject named by an array hole', () => {
  const m = mix<string | undefined, Pose>(K);
  m.sync(0);
  const subjects = new Array<string | undefined>(2);
  subjects[1] = 'a';
  const prior = m.cue({
    patch: spring<string | undefined, Pose>('x', { from: 0, to: 10 }),
    subjects,
    tags: ['old'],
  });
  m.sync(16);
  m.probe(undefined);
  m.probe('a');
  m.cue({
    patch: spring<string | undefined, Pose>('x', { from: 0, to: 0 }),
    subjects: ['a'],
    replaces: 'old',
  });
  m.sync(32);
  expect(prior.state).toBe('live');
  expect(m.probe(undefined).x).toBeGreaterThan(0);
  expect(prior.weightOf('a')).toBe(0);
});

it('keeps the loans of two staggered replacements sharing a spring', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  m.sync(0);
  m.cue({ patch: flung(100), subjects: [a, b], tags: ['moving'] });
  const shared = flung(0);
  const first = m.cue({
    patch: shared,
    subjects: [a],
    replaces: 'moving',
    stagger: () => 50,
  });
  const second = m.cue({
    patch: shared,
    subjects: [b],
    replaces: 'moving',
    stagger: () => 50,
  });
  frame(m, 60, a, b);
  expect(speed(first, a, 0)).toBeCloseTo(100);
  expect(speed(second, b, 0)).toBeCloseTo(100);
  m.close();
});

it('borrows from an unframed donor that uses the same spring', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  m.sync(0);
  const shared = flung(100);
  m.cue({ patch: shared, subjects: [a], tags: ['moving'] });
  const next = m.cue({ patch: shared, subjects: [a], replaces: 'moving' });
  frame(m, 16, a);
  expect(speed(next, a, 0)).toBeCloseTo(200);
  m.close();
});

it('keeps the owner live while the replacement takes over its last child', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  m.sync(0);
  const owner = m.owns({});
  const old = m.cue({ owner, patch: flung(100), subjects: [a], tags: ['moving'] });
  frame(m, 16, a);
  const next = m.cue({ owner, patch: flung(0), subjects: [a], replaces: 'moving' });
  expect(old.state).toBe('done');
  expect(owner.state).toBe('live');
  expect(next.state).toBe('live');
  m.close();
});

it('retires a quiet tagged child while its sibling keeps the owner live', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const a = { id: 'a' };
  m.sync(0);
  const owner = m.owns({});
  const old = m.cue({
    owner,
    patch: keys<Part, Pose>(40, [{ at: 0, delta: { x: 1 } }]),
    subjects: [a],
    tags: ['moving'],
  });
  m.cue({ owner, patch: flung(0), subjects: [{ id: 'b' }], loop: true });
  frame(m, 16, a);
  frame(m, 60, a);
  expect(old.state).toBe('live');
  m.cue({ owner, patch: flung(0), subjects: [a], replaces: 'moving' });
  expect(old.state).toBe('done');
  m.close();
});

it('ignores a completed subject fade when projecting a replacement cue', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const a = { id: 'a' };
  const b = { id: 'b' };
  m.sync(0);
  const old = m.cue({ patch: flung(100), subjects: [a, b], tags: ['moving'] });
  frame(m, 16, a, b);
  old.fade({ subject: a, over: 50 });
  frame(m, 32, a, b);
  frame(m, 80, a, b);
  m.cue({ patch: spring<Part, Pose>('x', { from: 0, to: 0 }), subjects: [a], replaces: 'moving' });
  frame(m, 96, a, b);
  const played = m.probe(a).x;
  m.seek(32);
  expect(m.project(96).probe(a).x).toBeCloseTo(played, 9);
  m.close();
});

it('keeps an unread replacement loan in its life before dropping the subject', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 100, tape } });
  const a = { id: 'a' };
  const moving = glide<Part, Pose>('x', { from: 0, velocity: 400 });
  const next = glide<Part, Pose>('x', { from: 0, velocity: 0 });
  m.cue({ patch: moving, subjects: [a], tags: ['old'] });
  frame(m, 0, a);
  frame(m, 20);
  m.cue({ patch: next, subjects: [a], replaces: 'old' });
  frame(m, 40);
  frame(m, 50);
  const want = m.project(40).probe(a).x;
  expect(want).toBeGreaterThan(1);
  expect(motionOf<Part>(next)?.known(a)).toBeUndefined();
  m.drop(a);
  expect(m.project(40).probe(a).x).toBeCloseTo(want, 10);
  m.seek(40);
  expect(m.probe(a).x).toBeCloseTo(want, 10);
});

it('clears released subjects when a retained patch’s voice leaves history', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 100, tape } });
  const g = glide<Part, Pose>('x', { from: 0, velocity: 400 });
  const a = { id: 'a' };
  const h = m.cue({ patch: g });
  frame(m, 0, a);
  frame(m, 20);
  m.drop(a);
  frame(m, 30);
  h.fade({ over: 0 });
  expect(motionOf<Part>(g)?.released).toHaveLength(1);
  frame(m, 250);
  expect(motionOf<Part>(g)?.released).toHaveLength(0);
});

it('applies replayed retargets after the replacement borrows its velocity', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, tape } });
  const a = { id: 'a' };
  const next = flung(0);
  m.cue({ patch: flung(400), tags: ['donor'], subjects: [a] });
  frame(m, 0, a);
  frame(m, 20, a);
  m.cue({ patch: next, replaces: 'donor', subjects: [a] });
  frame(m, 40, a);
  next.to(a, -300);
  frame(m, 100, a);
  const want = m.probe(a).x;
  frame(m, 120);
  m.seek(0);
  expect(m.project(100).probe(a).x).toBeCloseTo(want, 10);
});

it('refuses a replacement cued while the mix dozes, which starts only at the wake', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
  for (let t = 0; !m.inert; t += 16) frame(m, t, a);
  expect(() =>
    m.cue({ patch: spring<Part, Pose>('x', { from: 0, to: 5 }), subjects: [a], replaces: 'k' }),
  ).toThrow(/starts at its cue/);
  expect(old.state).not.toBe('done');
});

it('refuses a replacement with an out-only anchor', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const old = m.cue({ patch: flung(400), subjects: [a], tags: ['k'] });
  frame(m, 0, a);
  expect(() =>
    m.cue({ patch: flung(0), subjects: [a], replaces: 'k', anchor: { out: 500 } }),
  ).toThrow(/starts at its cue/);
  expect(old.state).not.toBe('done');
});

it('refuses a cue made by the velocity callback a replacement reads', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const nested = () => m.cue({ patch: flung(0), subjects: [a] });
  const old = m.cue({
    patch: {
      ...patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      velocity: () => {
        nested();
        return { x: 5 };
      },
    },
    subjects: [a],
    tags: ['k'],
  });
  frame(m, 0, a);
  expect(() => m.cue({ patch: flung(0), subjects: [a], replaces: 'k' })).toThrow(
    /cannot cue inside/,
  );
  expect([old.state, m.voices().length]).toEqual(['live', 1]);
  // The read is over, so a cue of the host's own goes in.
  nested();
  expect(m.voices().length).toBe(2);
});

describe('a donor cued in the same moment under an owner', () => {
  type M = Mixer<Part, Pose>;
  const a = { id: 'a' };
  const made = () => mix<Part, Pose>(K) as unknown as M;
  /** The speed a spring replacing a glide just cued beside it takes from it. */
  const taken = (m: M, owner: ReturnType<M['owns']>) => {
    const by = { subjects: [a], owner };
    m.cue({ patch: glide<Part, Pose>('x', { from: 0, velocity: 300 }), tags: ['k'], ...by });
    const patch = spring<Part, Pose>('x', { from: 0, to: 0 });
    const next = m.cue({ patch, replaces: 'k', ...by });
    m.probe(a);
    return speed(next, a, 0);
  };

  it.each([
    ['cued with it', (m: M) => m.owns({}), 0],
    ['under way', (m: M) => m.owns({}), 48],
    ['held by another', (m: M) => m.owns({ owner: m.owns({}) }), 48],
  ])('lends the velocity it starts at, under one %s', (_name, own, wait) => {
    const m = made();
    m.sync(0);
    const owner = own(m);
    m.sync(wait);
    expect(taken(m, owner)).toBeCloseTo(300, 9);
  });

  it('lends nothing where its owner has yet to start', () => {
    const m = made();
    m.sync(0);
    const by = { subjects: [a] };
    m.cue({
      patch: glide<Part, Pose>('x', { from: 0, velocity: 300 }),
      tags: ['k'],
      owner: m.owns({ start: 500 }),
      ...by,
    });
    const next = m.cue({
      patch: spring<Part, Pose>('x', { from: 0, to: 0 }),
      replaces: 'k',
      ...by,
    });
    m.probe(a);
    expect(speed(next, a, 0)).toBe(0);
  });
});

it('reads both replacement velocities before replaying an arc takeover', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const a = { id: 'a' };
  const b = { id: 'b' };
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose>(500, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: [a],
    tags: ['first'],
  });
  m.cue({
    patch: patch<Part, Pose>(500, () => ({ x: 1 }), {
      writes: ['x'],
      velocity: () => ({ x: 100 * m.probe(a).x }),
    }),
    subjects: [b],
    tags: ['second'],
  });
  frame(m, 50, a, b);
  const first = spring<Part, Pose>('x', { from: 0, to: 0 });
  const second = spring<Part, Pose>('x', { from: 0, to: 0 });
  m.arc({
    enter: [
      { patch: first, replaces: 'first', subjects: [a], duration: 100 },
      { patch: second, replaces: 'second', subjects: [b], duration: 100 },
    ],
  });
  frame(m, 70, b);
  const want = m.probe(b).x;
  expect(want).toBeGreaterThan(0);
  m.seek(0);
  expect(m.project(70).probe(b).x).toBeCloseTo(want, 9);
  m.sync(140);
  expect(m.probe(b).x).toBeCloseTo(want, 9);
  m.close();
});

it('replays a single cue with the velocity its donor originally lent', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const a = { id: 'a' };
  let velocity = 100;
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose>(500, () => ({ x: 1 }), {
      writes: ['x'],
      velocity: () => ({ x: velocity }),
    }),
    subjects: [a],
    tags: ['moving'],
  });
  frame(m, 50, a);
  const next = spring<Part, Pose>('x', { from: 0, to: 0 });
  m.cue({ patch: next, replaces: 'moving', subjects: [a] });
  frame(m, 70, a);
  const want = m.probe(a).x;
  expect(want).toBeGreaterThan(0);
  velocity = 200;
  m.seek(0);
  expect(m.project(70).probe(a).x).toBeCloseTo(want, 9);
  m.sync(140);
  expect(m.probe(a).x).toBeCloseTo(want, 9);
  m.close();
});

it('keeps the recipient loan when a shared motion donor parts one subject', () => {
  const m = mix<Part, Pose>(K);
  const a = { id: 'a' };
  const b = { id: 'b' };
  m.sync(0);
  const moving = glide<Part, Pose>('x', { from: 0, velocity: 100 });
  const donor = m.cue({ patch: moving, subjects: [a, b], tags: ['moving'] });
  const next = m.cue({ patch: moving, subjects: [a], replaces: 'moving' });
  expect(motionOf<Part>(moving)?.loanFor(a)?.velocity[0]).toBeCloseTo(100);
  frame(m, 16, a, b);
  expect(speed(next, a, 0)).toBeCloseTo(200);
  expect(speed(donor, b, 0)).toBeCloseTo(100);
  m.close();
});
