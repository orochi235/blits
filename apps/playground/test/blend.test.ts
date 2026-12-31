import { keys, mix } from '@msb235/blits';
import {
  blendActivationFault,
  setBlend,
  stopOf,
  stopText,
  syncBlend,
  withVoice,
} from '@pg/blits/blend';
import { close, compile } from '@pg/blits/compile';
import type { Composition, PatchSource, Voice } from '@pg/blits/composition';
import { cueBlend } from '@pg/blits/cueBlend';
import { flowOf } from '@pg/blits/flow';
import { FRAME } from '@pg/blits/frame';
import { KIT, type Mixed } from '@pg/blits/kit';
import { load } from '@pg/blits/load';
import type { Subject } from '@pg/blits/stage';
import { timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, same, scoreOf, subjects, voice } from './helpers';

const stopsOf = (scale: number) => [
  { at: 0, delta: { scale: 1 } },
  { at: 1, delta: { scale } },
];
const patchOf = (scale: number): Extract<PatchSource, { kind: 'keys' }> => ({
  kind: 'keys',
  period: 400,
  stops: stopsOf(scale),
});
const SCALES = [2, 3, 5];
const member = (i: number, over: Partial<Voice> = {}) =>
  voice({ id: `m${i}`, patch: patchOf(SCALES[i] as number), role: 'tone', ...over });
const BY = '(s) => s.x';
const blended = (voices: Voice[], by = BY): Composition => ({
  ...comp(voices),
  blends: { tone: { code: by } },
});
const three = (over: Partial<Voice> = {}) => blended([0, 1, 2].map((i) => member(i, over)));

describe('a blend', () => {
  it('gives the poses of the hand-written mix.blend', () => {
    const built = compile(three({ start: 100, fade: { in: 200 }, loop: 2 }), subjects);
    expect(built.errors).toEqual([]);
    const m = mix<Subject, Mixed>(KIT, { stepMs: FRAME });
    const handles = m.blend(
      SCALES.map((k) => keys(400, stopsOf(k))),
      (s) => s.x,
      { start: 100, fade: { in: 200 }, loop: 2 },
    );
    same(built, m);
    expect([...built.handles.keys()]).toEqual(['m0', 'm1', 'm2']);
    expect(built.blendMembers.get('tone')).toEqual(['m0', 'm1', 'm2']);
    expect(built.handles.get('m2')?.state).toBe(handles[2]?.state);
  });

  it('shows nonadjacent blend stops in cue order and uses that order for tag queries', () => {
    const ordinary = voice({ id: 'middle', patch: patchOf(2), loop: false, tags: ['lead'] });
    const a = member(0, { loop: false });
    const short = member(1, { patch: { ...patchOf(3), period: 150 }, tags: ['lead'], loop: false });
    const asking = (resolver?: 'first' | 'latest') =>
      blended([
        a,
        ordinary,
        short,
        voice({
          id: 'waiting',
          patch: patchOf(2),
          loop: false,
          anchor: { start: { after: { tag: 'lead', ...(resolver ? { resolver } : {}) } } },
        }),
      ]);
    const c = asking();
    const built = compile(c, subjects);
    expect(built.errors).toEqual([]);
    expect([...built.handles.keys()]).toEqual(['m0', 'm1', 'middle', 'waiting']);
    expect(scoreOf(c, subjects).clips.map((clip) => clip.id)).toEqual([
      'm0',
      'm1',
      'middle',
      'waiting',
    ]);
    const from = (x: typeof c) => Object.values(timingOf(x).picks)[0]?.from;
    expect(from(asking('latest'))).toEqual(['voice:m1', 'voice:middle']);
    expect(from(asking('first'))).toEqual(['voice:m1']);
    expect(from(c)).toEqual(['voice:middle']);
    for (let at = 0; at <= 500; at += 10) built.transport.sync(at);
    expect(
      built.mix.marks(0, 500).find((mark) => mark.name === 'waiting' && mark.mark === 'start')
        ?.timestamp,
    ).toBe(400);
  });

  it('plays each member alone in its solo mix, the solos folding to the blend', () => {
    const built = compile(three(), subjects, { solos: true });
    for (let t = 0; t <= 600; t += FRAME) {
      built.transport.sync(t);
      for (const s of subjects) {
        const alone = [...built.solos.values()].map((solo) => solo.probe(s).scale as number);
        const moved = alone.filter((x) => Math.abs(x - 1) > 1e-9);
        expect(moved.length).toBeLessThanOrEqual(2);
        if (s.x === 0) expect(alone[0]).toBeCloseTo(built.mix.probe(s).scale as number, 9);
      }
    }
  });

  it('spaces its stops evenly from 0 to 1', () => {
    expect([0, 1, 2].map((i) => stopOf(i, 3))).toEqual([0, 0.5, 1]);
    const stops = (n: number) =>
      Array.from({ length: n }, (_, i) => stopText(i, n).replace(/.*full at /, ''));
    expect(stops(1)).toEqual(['the only voice: always full']);
    expect(stops(2)).toEqual(['0', '1']);
    expect(stops(3)).toEqual(['0', '0.5', '1']);
    expect(stops(4)).toEqual(['0', '1/3', '2/3', '1']);
    expect(stops(5)).toEqual(['0', '0.25', '0.5', '0.75', '1']);
  });

  it('cues each member under its own name, tags, and hits', () => {
    const c = blended([
      member(0, { tags: ['low'] }),
      member(1),
      member(2, { hits: [{ at: 0, event: 'top' }] }),
      voice({ id: 'w', patch: patchOf(7), anchor: { start: { with: 'm2', by: 50 } } }),
    ]);
    for (const solos of [false, true]) {
      const built = compile(c, subjects, { solos });
      expect(built.errors).toEqual([]);
      const mixes = [built.mix, ...built.solos.values()];
      built.transport.sync(0);
      for (const m of mixes) {
        const starts = m.marks(0, 1000).filter((x) => x.mark === 'start');
        expect(starts.map((x) => [x.name, x.timestamp])).toEqual([
          ['m0', 0],
          ['m1', 0],
          ['m2', 0],
          ['w', 50],
        ]);
        expect(m.voices('low')).toHaveLength(1);
      }
    }
  });

  it('records runtime signal faults for the blend rather than either member', () => {
    const c = blended([member(0), member(1)], '() => { throw new Error("bad blend"); }');
    const built = compile(c, subjects, { solos: true });
    built.transport.sync(100);
    built.mix.probe(subjects[0] as Subject);
    expect(built.blendFaults.get('tone')?.first).toBe('bad blend');
    expect(built.faults.get('m0')?.count).toBe(0);
    expect(built.faults.get('m1')?.count).toBe(0);
  });

  it('reports an out-of-pass blend hit on the member that owns it', () => {
    const c = blended([member(0), member(1, { hits: [{ at: 600, event: 'late' }] })]);
    const built = compile(c, subjects);
    expect(built.handles.size).toBe(0);
    expect(built.errors.map((error) => [error.voice, error.field])).toEqual([
      ['m1', 'hits'],
      ['m0', 'role'],
    ]);
  });

  it('errors on its signal, and on a member whose spec strays', () => {
    const bad = compile(blended([member(0), member(1)], '(s) => ('), subjects);
    expect(bad.errors.map((e) => [e.voice, e.field])).toEqual([
      ['m0', 'blend'],
      ['m1', 'blend'],
    ]);
    expect(bad.handles.size).toBe(0);
    expect(bad.blendMembers.has('tone')).toBe(false);
    const stray = compile(blended([member(0), member(1, { rate: 2 })]), subjects);
    expect(stray.errors.map((e) => [e.voice, e.field])).toEqual([
      ['m1', 'role'],
      ['m0', 'role'],
    ]);
    expect(stray.handles.size).toBe(0);
    for (const odd of [{ stepMs: 4 }, { catchUp: 'fresh' as const }]) {
      const strays = compile(blended([member(0), member(1, odd)]), subjects);
      expect(strays.errors.map((e) => [e.voice, e.field])).toEqual([
        ['m1', 'role'],
        ['m0', 'role'],
      ]);
    }
  });

  it("cues a member whose own weight fails to compile, since the blend's signal stands in for it", () => {
    const c = blended([0, 1].map((i) => member(i, { weight: { code: '(s) => (' } })));
    const b = compile(c, subjects);
    expect(b.errors).toEqual([]);
    expect([...b.handles.keys()]).toEqual(['m0', 'm1']);
  });
});

describe('editing a blend', () => {
  it('makes an edit to one member on all, and leaves its patch, name, tags, and hits alone', () => {
    const c = three();
    const next = withVoice(c, {
      ...member(1),
      rate: 2,
      name: 'mid',
      stagger: { code: '(s) => 9' },
    });
    expect(next.voices.map((v) => v.rate)).toEqual([2, 2, 2]);
    expect(next.voices.map((v) => v.stagger?.code)).toEqual(['(s) => 9', '(s) => 9', '(s) => 9']);
    expect(next.voices.map((v) => v.name)).toEqual(['m0', 'mid', 'm2']);
    const tagged = withVoice(c, { ...member(1), tags: ['mid'], hits: [{ at: 0, event: 'x' }] });
    expect(tagged.voices.map((v) => v.tags)).toEqual([undefined, ['mid'], undefined]);
    expect(tagged.voices.map((v) => v.hits?.length)).toEqual([undefined, 1, undefined]);
    expect(next.voices[0]?.patch).toBe(c.voices[0]?.patch);
  });

  it('uses the shortest pass for new shared marks and reopens saved marks outside it', () => {
    const long = member(0, { patch: { ...patchOf(2), period: 1000 }, marks: { peak: 800 } });
    const short = member(1);
    const plain = comp([long, short]);
    expect(setBlend(plain, 'tone', { code: BY })).toBe(plain);

    const active = blended([{ ...long, marks: undefined }, short]);
    expect(withVoice(active, long)).toBe(active);

    const saved = blended([long, { ...short, marks: long.marks }]);
    const reopened = load(JSON.parse(JSON.stringify(saved)));
    expect(reopened).toEqual(saved);
    if (!reopened) throw new Error('saved blend failed to open');
    expect(compile(reopened, subjects).errors.map((error) => [error.voice, error.field])).toEqual([
      ['m1', 'marks'],
      ['m0', 'role'],
    ]);
  });

  it("makes one member's marks every member's, since blits gives a blend member no marks of its own", () => {
    const next = withVoice(three(), { ...member(1), marks: { peak: 200 } });
    expect(next.voices.map((v) => v.marks)).toEqual([{ peak: 200 }, { peak: 200 }, { peak: 200 }]);
    const stray = blended([member(0), member(1, { marks: { peak: 200 } })]);
    const built = compile(stray, subjects);
    expect(built.errors.map((e) => [e.voice, e.error])).toEqual([
      ['m1', "a blend plays its voices by one spec: its marks is not m0's"],
      ['m0', 'its blend has errors'],
    ]);
  });

  it('gives a voice that joins the fields the blend shares', () => {
    const c = blended([member(0, { rate: 3 }), voice({ id: 'x', patch: patchOf(7) })]);
    const next = withVoice(c, { ...(c.voices[1] as Voice), role: 'tone' });
    expect(next.voices.map((v) => v.rate)).toEqual([3, 3]);
    const dragged = editOf(c, { clip: 'x', kind: 'group', with: 'm0' });
    expect(dragged.voices.map((v) => [v.role, v.rate])).toEqual([
      ['tone', 3],
      ['tone', 3],
    ]);
  });

  it('refuses joining a blend when the shared anchor would name the joining voice', () => {
    const sibling = voice({ id: 'b', patch: patchOf(3), loop: false });
    const lead = member(0, { loop: false, anchor: { start: { after: 'b' } } });
    const c = blended([lead, sibling]);
    expect(withVoice(c, { ...sibling, role: 'tone' })).toBe(c);
    expect(editOf(c, { clip: 'b', kind: 'group', with: 'm0' })).toBe(c);
    const plain = comp([lead, { ...sibling, role: 'tone' }]);
    expect(setBlend(plain, 'tone', { code: BY })).toBe(plain);
  });

  it('follows a score edit, and drops a blend left with no voices', () => {
    const moved = editOf(three(), { clip: 'm2', kind: 'move', start: 250 });
    expect(moved.voices.map((v) => v.start)).toEqual([250, 250, 250]);
    const c = blended([member(0)]);
    expect(withVoice(c, { ...member(0), role: undefined }).blends).toBeUndefined();
    expect(syncBlend({ ...c, voices: [] }, 'm0').blends).toBeUndefined();
  });

  it('refuses adding shared current-value capture to a blend with a non-key patch', () => {
    const capture = member(0, { from: 'current' });
    const fn = member(1, {
      patch: { kind: 'fn', period: 500, writes: ['glow'], at: '() => ({ glow: 1 })' },
    });
    const plain = comp([capture, fn]);
    expect(compile(plain, subjects).errors).toEqual([]);
    expect(setBlend(plain, 'tone', { code: BY })).toBe(plain);
    const active = blended([member(0), fn]);
    expect(withVoice(active, capture)).toBe(active);
    const ordinary = { ...fn, role: undefined };
    const joined = blended([capture, ordinary]);
    expect(editOf(joined, { clip: ordinary.id, kind: 'group', with: capture.id })).toBe(joined);
  });

  it('blends a role from its first voice, and unblends it', () => {
    const plain = comp([member(0, { rate: 2 }), member(1)]);
    const on = setBlend(plain, 'tone', { code: BY });
    expect(on.blends).toEqual({ tone: { code: BY } });
    expect(on.voices.map((v) => v.rate)).toEqual([2, 2]);
    expect(setBlend(on, 'tone', undefined).blends).toBeUndefined();
  });

  it('matches shared fields whatever order their keys were written in', () => {
    const c = blended([
      member(0, { fade: { in: 100, out: 200 } }),
      member(1, { fade: { out: 200, in: 100 } }),
    ]);
    const b = compile(c, subjects);
    expect(b.errors).toEqual([]);
    expect([...b.handles.keys()]).toEqual(['m0', 'm1']);
  });

  it('blends the role __proto__ like any other', () => {
    const plain = comp([member(0, { role: '__proto__' }), member(1, { role: '__proto__' })]);
    const on = setBlend(plain, '__proto__', { code: BY });
    expect(Object.hasOwn(on.blends ?? {}, '__proto__')).toBe(true);
  });
});

describe('a blend elsewhere', () => {
  it('loads, and refuses a signal that is no expression', () => {
    const c = three();
    expect(load(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(load({ ...c, blends: { tone: 'x' } })).toBeNull();
  });

  it('labels its clips, and feeds each voice from the one signal in the flow', () => {
    const c = blended([member(0), member(1)], 'level("k")');
    expect(scoreOf(c, subjects).clips.map((x) => x.label)).toEqual([
      'm0 · keys · blend',
      'm1 · keys · blend',
    ]);
    const edges = flowOf({ ...c, levels: [{ name: 'k', value: 0, min: 0, max: 1 }] }).edges;
    expect(edges.filter((e) => e.from === 'level:k').map((e) => [e.from, e.to])).toEqual([
      ['level:k', 'step:voice:m0:blend'],
      ['level:k', 'step:voice:m1:blend'],
    ]);
  });
});

it('counts a missing blend selector result as a runtime fault', () => {
  const built = compile(blended([member(0), member(1)], '(s) => { s.col / 4 }'), subjects);
  try {
    built.transport.sync(100);
    built.mix.probe(subjects[0] as Subject);
    expect(built.blendFaults.get('tone')?.first).toBe('blend takes a number');
  } finally {
    close(built);
  }
});

const constant = (scale: number, period = 400): Extract<PatchSource, { kind: 'keys' }> => ({
  kind: 'keys',
  period,
  stops: [{ at: 0, delta: { scale } }],
});

it.each([true, false])(
  'keeps a generated blend separate from the same authored role, lanes %s',
  (lanes) => {
    const c = {
      ...blended(
        [
          member(0, { patch: constant(2) }),
          member(1, { patch: constant(3) }),
          voice({ id: 'ordinary', role: 'blend:1', patch: constant(5) }),
        ],
        '() => 0',
      ),
      mix: { lanes },
    };
    const built = compile(c, subjects);
    try {
      built.transport.sync(0);
      expect(built.mix.probe(subjects[0] as Subject).scale).toBe(10);
    } finally {
      close(built);
    }
  },
);

it('plays the same blend share in the full mix and the member solo with different patch periods', () => {
  const c = blended(
    [
      member(0, { patch: constant(2, 400), loop: true }),
      member(1, { patch: constant(3, 800), loop: true }),
    ],
    '(s, set) => set.timestamp >= 500 && set.pass === 0 && set.state === undefined ? 1 : 0',
  );
  const built = compile(c, subjects, { solos: true });
  try {
    const subject = subjects[0] as Subject;
    built.transport.sync(0);
    built.mix.probe(subject);
    built.solos.get('m1')?.probe(subject);
    built.transport.sync(500);
    expect(built.mix.probe(subject).scale).toBe(3);
    expect(built.solos.get('m1')?.probe(subject).scale).toBe(3);
  } finally {
    close(built);
  }
});

it('refuses to enable a blend whose shared anchor would make a member wait on itself', () => {
  const c = comp([member(0, { anchor: { start: { after: 'm1' } } }), member(1, { loop: false })]);
  expect(setBlend(c, 'tone', { code: '0.5' })).toBe(c);
});

it('keeps wave metadata out of silent siblings and cueing active alternatives', () => {
  const c = blended(
    [
      member(0, {
        patch: {
          kind: 'wave',
          period: 400,
          shape: 'sine',
          cycles: 1,
          phase: 0,
          depth: { turn: 30 },
        },
      }),
      member(1),
    ],
    '() => 1',
  );
  const built = compile(c, subjects, { solos: true });
  built.transport.sync(100);
  expect(built.errors).toEqual([]);
  expect(built.solos.get('m1')?.probe(subjects[0] as Subject).scale).toBeGreaterThan(1);
  expect(built.solos.get('m1')?.probe(subjects[0] as Subject).turn).toBe(0);
});

it('matches an anchor by a silent blend member’s written channel', () => {
  const c = blended(
    [
      member(0, {
        loop: false,
        patch: { kind: 'keys', period: 400, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
      member(1, { loop: false }),
      voice({ id: 'follow', patch: patchOf(4), anchor: { start: { after: { writes: 'glow' } } } }),
    ],
    '() => 0',
  );
  const built = compile(c, subjects, { solos: true });
  built.transport.sync(0);
  const solo = built.solos.get('follow');
  expect(built.errors).toEqual([]);
  expect(built.mix.probe(subjects[0] as Subject).glow).toBe(1);
  expect(solo?.probe(subjects[0] as Subject).glow).toBe(0);
  built.transport.sync(450);
  const start = (m: typeof solo) =>
    m?.marks(0, 1000).find((e) => e.name === 'follow' && e.mark === 'start')?.timestamp;
  expect(start(solo)).toBe(start(built.mix));
  expect(start(solo)).toBe(400);
});

it('silences only values when a keys blend captures the current value', () => {
  const c = blended([member(0, { from: 'current' }), member(1, { from: 'current' })], '() => 0');
  const built = compile(c, subjects, { solos: true });
  built.transport.sync(0);
  built.transport.sync(150);
  const sample = subjects[0] as Subject;
  expect(built.errors).toEqual([]);
  expect(built.solos.get('m0')?.probe(sample).scale).toBeGreaterThan(1);
  expect(built.solos.get('m1')?.probe(sample).scale).toBe(1);
});

it('allows blending under a span only when its children play together', () => {
  const voices = [
    member(0, { owner: 'span', loop: false }),
    member(1, { owner: 'span', loop: false }),
  ];
  const queued = comp(voices, [group({ id: 'span', kind: 'span', span: {} })]);
  expect(blendActivationFault(queued, 'tone')).toMatch(/together/);
  expect(setBlend(queued, 'tone', { code: BY })).toBe(queued);

  const together = comp(voices, [group({ id: 'span', kind: 'span', span: { order: 'together' } })]);
  const next = setBlend(together, 'tone', { code: BY });
  const built = compile(next, subjects);
  try {
    expect(built.blendMembers.get('tone')).toEqual(['m0', 'm1']);
  } finally {
    close(built);
  }
  const spring = voice({ id: 'spring', patch: { kind: 'spring', channel: 'scale', opts: {} } });
  const withSpring = { ...next, voices: [...next.voices, spring] };
  expect(withVoice(withSpring, { ...spring, role: 'tone' })).toBe(withSpring);
});

it.each([
  ['loops for good', { loop: true }, /loops for good/],
  ['has a start', { start: 100 }, /takes no start/],
  ['has a start anchor', { anchor: { start: { with: 'x' } } }, /no start anchor/],
])('refuses a blend under a span whose first voice %s', (_what, over, why) => {
  const under = { owner: 'span', loop: false };
  const c = comp(
    [member(0, { ...under, ...over }), member(1, under)],
    [group({ id: 'span', kind: 'span', span: { order: 'together' } })],
  );
  expect(blendActivationFault(c, 'tone')).toMatch(why);
  expect(setBlend(c, 'tone', { code: BY })).toBe(c);
});

it('protects sibling-scoped anchors when blending or joining a blend', () => {
  for (const [leadOwner, memberOwner] of [
    [undefined, 'g'],
    ['g', undefined],
  ]) {
    const a = member(0, { ...(leadOwner === undefined ? {} : { owner: leadOwner }) });
    const b = member(1, { ...(memberOwner === undefined ? {} : { owner: memberOwner }) });
    const follower = member(2, {
      role: 'solo',
      ...(memberOwner === undefined ? {} : { owner: memberOwner }),
      anchor: { start: { after: b.name } },
    });
    const groups = [group({ id: 'g' })];
    const c = comp([a, b, follower], groups);
    expect(blendActivationFault(c, 'tone')).toMatch(/anchor/);
    expect(setBlend(c, 'tone', { code: BY })).toBe(c);
    const active = {
      ...comp([a, { ...b, role: 'solo' }, follower], groups),
      blends: { tone: { code: BY } },
    };
    expect(withVoice(active, b)).toBe(active);
  }
});

it('keeps a blend whose cue order prevents a last-match anchor cycle', () => {
  const c = blended([
    member(0, { anchor: { start: { with: 'reply' } } }),
    member(1, { role: 'solo', tags: ['lead'], start: 100 }),
    member(2, { tags: ['lead'], anchor: { start: { with: 'reply' } } }),
    member(0, {
      id: 'reply',
      name: 'reply',
      role: 'solo',
      anchor: { start: { with: { tag: 'lead' } } },
    }),
  ]);
  expect(setBlend(c, 'tone', undefined)).toBe(c);
});

it('checks the reordered blend before rejecting a lost mark', () => {
  const c = comp([
    member(0),
    voice({ id: 'middle', patch: patchOf(1), tags: ['lead'], marks: { peak: 100 } }),
    member(1, { tags: ['lead'], marks: { peak: 200 } }),
    voice({
      id: 'reply',
      patch: patchOf(1),
      anchor: { start: { of: { tag: 'lead' }, mark: 'peak' } },
    }),
  ]);
  expect(blendActivationFault(c, 'tone')).toBeNull();
  expect(setBlend(c, 'tone', { code: BY }).blends?.tone?.code).toBe(BY);
});

it('reports a self-wait before enabling a blend', () => {
  const c = comp([member(0, { anchor: { start: { with: 'm1' } } }), member(1)]);
  expect(blendActivationFault(c, 'tone')).toMatch(/own mark/);
});

it('preserves a playable together-span blend when a member is edited backward', () => {
  const c = {
    ...comp(
      [member(0, { owner: 's', loop: false }), member(1, { owner: 's', loop: false })],
      [group({ id: 's', kind: 'span', span: { order: 'together' } })],
    ),
    blends: { tone: { code: BY } },
  };
  expect(withVoice(c, { ...member(1, { owner: 's', loop: false }), rate: -1 })).toBe(c);
});

it('keeps the track of each member in a blend', () => {
  const m = mix<Subject, Mixed>(KIT);
  const patch = keys<Subject, Mixed>(100, [{ at: 0, delta: { scale: 1 } }]);
  cueBlend(
    m,
    [
      { id: 'first', spec: { patch, name: 'first', track: 'foreground' } },
      { id: 'second', spec: { patch, name: 'second', track: 'background' } },
    ],
    () => 0.5,
    null,
  );
  m.sync(0);
  m.sync(50);
  expect(
    m
      .marks(0, 50)
      .filter((mark) => mark.mark === 'start')
      .map((mark) => mark.track),
  ).toEqual(['foreground', 'background']);
});

it.each([true, false])(
  'rests a faulted blend selector for each affected subject, lanes %s',
  (lanes) => {
    const c = blended(
      [member(0, { patch: constant(2) }), member(1, { patch: constant(3) })],
      's => { if (s.col === 0) throw Error("missing sample"); return 1; }',
    );
    const built = compile({ ...c, mix: { ...c.mix, lanes } }, subjects);
    try {
      built.transport.sync(100);
      expect(built.mix.probe(subjects[0] as Subject).scale).toBe(1);
      expect(built.mix.probe(subjects[1] as Subject).scale).toBe(3);
    } finally {
      close(built);
    }
  },
);
