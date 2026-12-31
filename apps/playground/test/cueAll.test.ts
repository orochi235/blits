import type { Mix } from '@msb235/blits';
import { compile } from '@pg/blits/compile';
import type { Composition, PatchSource, Voice } from '@pg/blits/composition';
import { type CueContext, cueAll } from '@pg/blits/cueGroups';
import { scopeOf } from '@pg/blits/expr';
import { FRAME } from '@pg/blits/frame';
import { KIT, type Mixed } from '@pg/blits/kit';
import { clipsOf } from '@pg/blits/score';
import type { Spec } from '@pg/blits/spec';
import type { Subject } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

const blip = {
  kind: 'keys',
  period: 300,
  stops: [
    { at: 0, delta: { glow: 0 } },
    { at: 1, delta: { glow: 1 } },
  ],
} as PatchSource;

const play = (c: Composition, ms: number) => {
  const b = compile(c, subjects, { solos: true, listed: false });
  for (let t = 0; t <= ms; t += FRAME) b.transport.sync(t);
  return b;
};

describe('a blank score', () => {
  it('is kept, so a voice anchored on it finds the voice it names', () => {
    const b = play(
      comp([
        voice({ id: 'first', score: '', loop: false, patch: blip }),
        voice({
          id: 'second',
          score: '',
          loop: false,
          patch: blip,
          anchor: { start: { after: { name: 'first', score: '' } } },
        }),
      ]),
      500,
    );
    expect(b.errors).toEqual([]);
    expect(b.handles.get('second')?.state).not.toBe('pending');
  });
});

/** A mix that keeps the role and weight of every voice cued on it, by name. */
function recorder() {
  const cued = new Map<string, { role?: string; weight?: unknown }>();
  const m = {
    cue: (s: Spec) => {
      cued.set(s.name ?? '', { role: s.role, weight: s.weight });
      return {};
    },
    blend: (members: { name?: string }[]) =>
      members.map((x) => {
        cued.set(x.name ?? '', { role: 'blend' });
        return {};
      }),
    owns: () => ({}),
    span: () => ({}),
  };
  return { cued, m: m as unknown as Mix<Subject, Mixed> };
}

const cx = (only: string | null): CueContext => ({
  scope: scopeOf([]),
  kit: KIT,
  only,
  errors: [],
  faults: new Map(),
});

const tone = (id: string, over: Partial<Voice> = {}) =>
  voice({ id, role: 'morph', patch: blip, ...over });
const blended = (voices: Voice[]): Composition => ({
  ...comp(voices),
  blends: { morph: { code: '() => 0.5' } },
});

describe("a blend's solo", () => {
  it('plays its members in a role no other voice can hold', () => {
    const c = blended([voice({ id: 'k', role: 'blend morph', patch: blip }), tone('a'), tone('b')]);
    const { cued, m } = recorder();
    cueAll(c, m, cx('a'));
    expect(cued.get('a')?.role).not.toBe(cued.get('k')?.role);
    expect(cued.get('b')?.role).toBe(cued.get('a')?.role);
  });
});

it('keeps a backward spring’s end in the follower’s solo', () => {
  const built = play(
    blended([
      tone('spring', {
        rate: -1,
        seek: 100,
        loop: false,
        patch: {
          kind: 'spring',
          channel: 'scale',
          opts: { from: 1, to: 2 },
        },
      }),
      tone('keys', { rate: -1, seek: 100, loop: false }),
      voice({ id: 'follower', patch: blip, loop: false, anchor: { start: { after: 'spring' } } }),
    ]),
    200,
  );
  expect(built.errors).toEqual([]);
  const start = (m: Mix<Subject, Mixed> | undefined) =>
    m?.marks(0, 300).find((mark) => mark.name === 'follower' && mark.mark === 'start')?.timestamp;
  expect(start(built.mix)).toBeCloseTo(100);
  expect(start(built.solos.get('follower'))).toBeCloseTo(100);
});

it('runs the muted sibling until the same rest deadline without folding its sample', () => {
  const pose = (scale: number): PatchSource => ({
    kind: 'fn',
    period: 0,
    writes: ['scale'],
    at: `() => ({ scale: ${scale} })`,
  });
  const b = play(blended([tone('move', { patch: pose(2) }), tone('other', { patch: pose(1) })]), 0);
  expect(b.errors).toEqual([]);
  const solo = b.solos.get('other') as Mix<Subject, Mixed>;
  const subject = subjects[0] as Subject;
  const full = b.handles.get('move');
  const muted = b.soloVoices.get('other')?.handles.get('move');
  expect(muted).toBeDefined();
  expect(solo.probe(subject).scale).toBe(1);
  for (const h of [full, muted]) h?.fade({ at: 'rest', deadline: 1000 });
  for (const now of [100, 500, 999]) {
    b.transport.sync(now);
    b.mix.probe(subject);
    solo.probe(subject);
    expect(muted?.state).toBe(full?.state);
    expect(muted?.state).not.toBe('done');
  }
  b.transport.sync(1001);
  expect(muted?.state).toBe(full?.state);
});

describe('a name', () => {
  it('is not held by a voice left out for errors', () => {
    const b = compile(
      comp([
        voice({ id: 'a', name: 'pulse', weight: { code: '(' }, patch: blip }),
        voice({ id: 'b', name: 'pulse', patch: blip }),
      ]),
      subjects,
      { listed: false },
    );
    expect(b.handles.has('b')).toBe(true);
    expect(b.errors.map((e) => e.voice)).toEqual(['a']);
  });
});

describe('a blend with a broken member', () => {
  it('is left out whole, its other members told why', () => {
    const b = compile(
      blended([
        tone('a'),
        tone('b', { patch: { kind: 'fn', period: 300, writes: ['glow'], at: '(' } }),
        tone('c'),
      ]),
      subjects,
      { listed: false },
    );
    expect([...b.handles.keys()]).toEqual([]);
    expect(b.errors).toContainEqual({
      voice: 'a',
      field: 'role',
      error: 'its blend has errors',
      line: null,
    });
    expect(b.errors).toContainEqual(expect.objectContaining({ voice: 'b', field: 'at' }));
  });
});

describe('a solo', () => {
  it('cues no member of a blend the full mix refused', () => {
    const b = compile(
      blended([
        voice({ id: 'k', patch: blip }),
        tone('a'),
        tone('b', { hits: [{ at: 600, event: 'late' }] }),
      ]),
      subjects,
      { solos: true, listed: false },
    );
    expect(b.errors).toMatchObject([
      { voice: 'b', field: 'hits' },
      { voice: 'a', field: 'role' },
    ]);
    expect([...b.handles.keys()]).toEqual(['k']);
    expect(b.solos.get('k')?.voices()).toHaveLength(1);
  });
});

it('marks every omitted blend member after the shared selector fails to compile', () => {
  const c = {
    ...blended([tone('a', { tags: ['member'] }), tone('b', { tags: ['member'] })]),
    voices: [
      tone('a', { tags: ['member'] }),
      tone('b', { tags: ['member'] }),
      voice({ id: 'watch', patch: blip, anchor: { start: { with: { tag: 'member' } } } }),
    ],
    blends: { morph: { code: '(' } },
  };
  const built = compile(c, subjects, { listed: false });
  try {
    const failures = new Set(built.errors.map((e) => e.voice ?? ''));
    expect([...failures]).toEqual(['a', 'b']);
    expect(timingOf(c, failures).picks['query:watch:start']?.from).toEqual([]);
    expect([...built.handles.keys()]).toEqual(['watch']);
  } finally {
    built.mix.close();
  }
});

it('records a nonnumeric group weight and folds it as zero', () => {
  const c = comp(
    [voice({ id: 'child', patch: blip, owner: 'g' })],
    [group({ id: 'g', weight: { code: '() => 1n' } })],
  );
  const built = play(c, 150);
  try {
    expect(built.errors).toEqual([]);
    expect(built.mix.probe(subjects[0] as Subject).glow).toBe(0);
    expect(built.faults.get('g')).toMatchObject({ first: 'weight takes a number' });
    expect(built.faults.get('g')?.count).toBeGreaterThan(0);
  } finally {
    built.mix.close();
  }
});

it('does not reserve a failed blend member’s name', () => {
  const c = {
    ...comp([
      voice({
        id: 'bad',
        name: 'same',
        role: 'fade',
        patch: { kind: 'spring', channel: 'scale', opts: {} },
      }),
      voice({ id: 'good', name: 'same', role: 'fade', patch: blip }),
    ]),
    blends: { fade: { code: '() => 0.5' } },
  };
  const built = compile(c, subjects);
  expect(built.errors).toContainEqual(expect.objectContaining({ voice: 'bad', field: 'opts.to' }));
  expect(built.errors.filter((error) => error.voice === 'good')).toEqual([
    { voice: 'good', field: 'role', error: 'its blend has errors', line: null },
  ]);
});

it('reports all omitted members when the mixer rejects one indexed member', () => {
  const anchor = { start: { after: 'b' } };
  const c = {
    ...comp([
      voice({ id: 'a', role: 'fade', patch: blip, anchor }),
      voice({ id: 'b', role: 'fade', patch: blip, anchor }),
    ]),
    blends: { fade: { code: '() => 0.5' } },
  };
  const built = compile(c, subjects);
  expect(built.handles.size).toBe(0);
  expect(built.errors).toContainEqual(expect.objectContaining({ voice: 'b', field: 'cue' }));
  expect(built.errors).toContainEqual({
    voice: 'a',
    field: 'role',
    error: 'its blend has errors',
    line: null,
  });
});

it('reports an invalid wave phase and still cues the other voices', () => {
  const c = comp([
    voice({
      id: 'bad',
      patch: {
        kind: 'wave',
        period: 1000,
        shape: 'sine',
        cycles: 1,
        phase: 1.05,
        depth: { glow: 1 },
      },
    }),
    voice({ id: 'good', patch: blip }),
  ]);
  const built = compile(c, subjects);
  expect(built.errors).toContainEqual(
    expect.objectContaining({ voice: 'bad', field: 'wave.phase' }),
  );
  expect([...built.handles.keys()]).toEqual(['good']);
});

it('keeps cyclic groups and their child on the score and reports why they cannot cue', () => {
  const c = comp(
    [voice({ id: 'child', owner: 'a', patch: blip }), voice({ id: 'free', patch: blip })],
    [group({ id: 'a', owner: 'b' }), group({ id: 'b', owner: 'a' })],
  );
  const built = compile(c, subjects);
  const score = clipsOf(c, subjects, { built });
  expect(score.headers.map((h) => h.id)).toEqual(['a', 'b']);
  expect(score.clips.map((clip) => clip.id)).toEqual(['free', 'child']);
  expect([...built.handles.keys()]).toEqual(['free']);
  expect(built.errors.map((e) => e.voice).sort()).toEqual(['a', 'b', 'child']);
  expect(built.errors.find((e) => e.voice === 'a')?.error).toContain('cycle');
});

it('ends a sibling that reads its weight when the full mix does, which weight 0 never would', () => {
  const settling: PatchSource = {
    kind: 'fn',
    period: 0,
    writes: ['scale'],
    at: '(p, s, setting) => ({ scale: setting.weight > 0 && setting.elapsed >= 300 ? 1 : 2 })',
  };
  const b = play(
    comp([voice({ id: 'sib', patch: settling }), voice({ id: 'lead', patch: blip })]),
    0,
  );
  expect(b.errors).toEqual([]);
  const solo = b.solos.get('lead') as Mix<Subject, Mixed>;
  const subject = subjects[0] as Subject;
  const full = b.handles.get('sib');
  const muted = b.soloVoices.get('lead')?.handles.get('sib');
  for (const h of [full, muted]) h?.fade({ at: 'rest' });
  const seen: (string | undefined)[] = [];
  for (let now = 0; now <= 400; now += 20) {
    b.transport.sync(now);
    b.mix.probe(subject);
    expect(solo.probe(subject).scale).toBe(1);
    expect([now, muted?.state]).toEqual([now, full?.state]);
    seen.push(full?.state);
  }
  expect(seen).toContain('fading');
  expect(seen.at(-1)).toBe('done');
});
