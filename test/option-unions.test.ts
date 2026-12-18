import { describe, expect, it } from 'vitest';
import type {
  Anchor,
  Easing,
  FadeOptions,
  Mix,
  MuteOptions,
  ProbeOptions,
  VoiceSpec,
} from '../src/index.js';
import { bind, curve, kit, mix, patch, sum, tween } from '../src/index.js';
import { play, type Show } from '../src/show.js';

interface Pose {
  x: number;
}
type Part = { id: string };
const K = kit<Pose>({ x: sum() });
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };
const one = (ms = 1000) => patch<Part, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });
/** What a JavaScript caller, or an object typed wider than the option, can pass. */
const loose = <T>(value: unknown): T => value as T;

const both = (m: Mix<Part, Pose>) => [m.probe(a).x, m.probe(b).x];

describe('a fade', () => {
  it('refuses a subject given as undefined, and fades nobody', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    const found = new Map<string, Part>().get('gone');
    for (const opts of [
      { subject: found },
      { subject: found, over: 0 },
      { subject: found, at: 'rest' },
      Object.create({ subject: undefined }),
    ]) {
      expect(() => h.fade(loose(opts))).toThrow(/subject is undefined/);
      expect(() => m.mute(loose(opts))).toThrow(/subject is undefined/);
    }
    m.sync(10);
    expect(h.state).toBe('live');
    expect(both(m)).toEqual([1, 1]);
  });

  it('is of the whole voice where every other option is undefined', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    h.fade({ over: undefined, at: undefined, deadline: undefined });
    expect(h.state).toBe('done');
    expect(both(m)).toEqual([0, 0]);
  });

  it('reads an option a class or a prototype gives, on a handle and on mute alike', () => {
    const opts = Object.create({ over: 0 }) as { over: number };
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: one(), loop: true, fade: { out: 500 } });
    const g = m.cue({ patch: one(), loop: true, fade: { out: 500 } });
    m.sync(0);
    h.fade(opts);
    expect(h.state).toBe('done');
    m.mute(opts);
    expect(g.state).toBe('done');
  });

  it('refuses an `at` that is neither a time nor rest', () => {
    const m = mix<Part, Pose>(K);
    const h = m.cue({ patch: one(), loop: true });
    m.sync(0);
    for (const at of ['Rest', null, Number.NaN]) {
      expect(() => h.fade(loose({ at }))).toThrow(/fade.* at/);
      expect(() => m.mute(loose({ at }))).toThrow(/fade.* at/);
    }
    expect(h.state).toBe('live');
  });
});

describe('mute', () => {
  it('refuses what it cannot do before it fades anything, voices or none', () => {
    const bad = [{ subject: a }, { deadline: 100 }, { at: 5, deadline: 100 }];
    for (const opts of bad) {
      const m = mix<Part, Pose>(K);
      expect(() => m.mute(loose(opts))).toThrow(/blits: /);
      const h = m.cue({ patch: one(), loop: true });
      m.owns({});
      m.sync(0);
      expect(() => m.mute(loose(opts))).toThrow(/blits: /);
      expect(h.state).toBe('live');
      m.sync(10);
      expect(both(m)).toEqual([1, 1]);
    }
  });

  it('takes a rest fade with the owners’ ramp', () => {
    const m = mix<Part, Pose>(K);
    const o = m.owns({});
    m.cue({ patch: one(), loop: true, owner: o });
    m.sync(0);
    m.mute({ at: 'rest', over: 100, deadline: 400 });
    m.sync(50);
    expect(m.probe(a).x).toBe(0.5);
  });
});

describe('an anchor', () => {
  const cue = (start: unknown) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: one(100), name: 'lead', start: 0 });
    return m.cue({ patch: one(), anchor: { start: loose<Anchor>(start) } });
  };
  const early = (earliest: unknown) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 1000 });
    return m.cue({ patch: one(), owner: s, earliest: loose<Anchor>(earliest) });
  };
  const faults: [string, unknown, RegExp][] = [
    ['two forms', { of: 'lead', mark: 'end', after: 'other' }, /not both of and after/],
    ['a join and a form', { all: [{ after: 'lead' }], with: 'lead' }, /not both with and all/],
    ['no form', {}, /an anchor takes one of/],
    ['a form left undefined', { after: undefined }, /an anchor takes one of/],
    ['a name in its place', 'lead', /an anchor takes one of/],
    ['a mark beside after', { after: 'lead', mark: 'in' }, /after .*takes no mark/],
    ['of with no mark', { of: 'lead' }, /of names a mark/],
    ['an offset on a join', { all: [{ after: 'lead' }], by: 50 }, /all takes no by/],
    ['a fault inside a join', { any: [{ after: 'lead' }, {}] }, /an anchor takes one of/],
    ['an offset that is not finite', { after: 'lead', by: Number.NaN }, /offset by a finite ms/],
  ];
  it.each(faults)('is refused with %s, in a placement and as `earliest`', (_, anchor, why) => {
    expect(() => cue(anchor)).toThrow(why);
    expect(() => early(anchor)).toThrow(why);
  });

  it('is refused the same where a show moves it by its cue’s length', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const show = loose<Show>({
      cues: [
        { kind: 'one', name: 'lead' },
        { kind: 'one', start: { after: 'lead', mark: 'in' }, length: 100 },
      ],
    });
    expect(() => play(m, show, { one: () => one() })).toThrow(/after .*takes no mark/);
  });

  it('takes every other field left undefined, and describes itself as it was written', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: one(100), name: 'lead', start: 0 });
    const start: Anchor = { before: 'lead', by: 20, after: undefined, mark: undefined };
    const out: Anchor = { any: [{ of: 'lead', mark: 'in', by: 5 }, { after: 'lead' }] };
    m.cue({ patch: one(), name: 'second', anchor: { start, out } });
    const told = m.describe().voices.find((v) => v.name === 'second')?.anchor;
    expect(told).toEqual({
      start: { before: 'lead', by: 20 },
      out: { any: [{ of: 'lead', mark: 'in', by: 5 }, { after: 'lead' }] },
    });
  });
});

describe('an easing', () => {
  const faults: [string, unknown, RegExp][] = [
    ['two forms', { bezier: [0, 0, 1, 1], steps: 4 }, /not both bezier and steps/],
    ['a jump beside linear', { linear: [0, 1], jump: 'start' }, /jump .*steps/],
    ['no form', {}, /takes one of bezier, steps and linear/],
  ];
  it.each(faults)('is refused with %s, in a curve and in a tween', (_, ease, why) => {
    expect(() => curve(loose(ease))).toThrow(why);
    expect(() => tween('x', { from: 0, to: 1, ms: 100, ease: loose<Easing>(ease) })).toThrow(why);
  });

  it('takes the forms it does not use left undefined', () => {
    const ease: Easing = { steps: 4, bezier: undefined, linear: undefined, jump: undefined };
    expect(curve(ease)(0.5)).toBe(curve({ steps: 4 })(0.5));
  });
});

describe('a role probe', () => {
  it('refuses roleWeights with no role, which would leave the map as it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const roleWeights = new Map([[7, 1]]);
    expect(() => m.probe(a, undefined, loose({ roleWeights }))).toThrow(/roleWeights .*role/);
    expect(() => m.probe(a, undefined, loose({ role: undefined, roleWeights }))).toThrow(/role/);
    expect(m.probe(a, undefined, { role: undefined })).toEqual({ x: 0 });
  });
});

describe('a bound cue', () => {
  it('takes subjects and target left undefined, as cue does', () => {
    const m = mix<Part, Pose>(K);
    bind(m, a).cue({ patch: one(), subjects: undefined, target: undefined });
    m.sync(0);
    expect(both(m)).toEqual([1, 0]);
  });
});

// Never run: naming them keeps the linter from calling them unused.
void [types, generic];

/** Never called: tsc checks it, so a refused call that starts compiling breaks the typecheck. */
function types(m: Mix<Part, Pose>, maybe: boolean, name: string | undefined) {
  const h = m.cue({ patch: one() });
  const named = { patch: one(), subjects: [a] } as VoiceSpec<Part, Pose>;
  // @ts-expect-error a handle's rest fade has no ramp of its own
  h.fade({ at: 'rest', over: 100 });
  // @ts-expect-error a subject's fade starts now
  h.fade({ subject: a, at: 100 });
  // @ts-expect-error a deadline is for a fade at rest
  h.fade({ at: 100, deadline: 100 });
  // @ts-expect-error mute fades whole voices
  m.mute({ subject: a });
  // @ts-expect-error roleWeights are a role's
  m.probe(a, undefined, { roleWeights: new Map() });
  // @ts-expect-error a bound cue names its own subject
  bind(m, a).cue({ patch: one(), target: () => true });
  // @ts-expect-error nor may a spec that can name some
  bind(m, a).cue(named);
  // @ts-expect-error one form, not two
  const two: Anchor = { after: 'lead', with: 'lead' };
  // @ts-expect-error after is its target's end
  const marked: Anchor = { after: 'lead', mark: 'in' };
  // @ts-expect-error a join has no offset of its own
  const moved: Anchor = { all: [], by: 10 };

  // What has to go on compiling.
  h.fade();
  h.fade({});
  h.fade({ ...(maybe ? { over: 100 } : {}) });
  h.fade(maybe ? { at: 'rest', deadline: 400 } : { over: 400 });
  h.fade({ ...(maybe && { over: 100 }), at: 500 });
  h.fade(maybe ? { subject: a } : undefined);
  const built: FadeOptions<Part> = {};
  built.over = 100;
  h.fade(built);
  const muted: MuteOptions = { at: 'rest', over: 100, deadline: 400 };
  m.mute(muted);
  m.mute({ at: 'rest', over: 100 });
  m.mute({ over: maybe ? 100 : undefined });
  const read: ProbeOptions = {};
  read.role = 'r';
  m.probe(a, undefined, read);
  m.probe(a, undefined, { role: name });
  m.probe(a, undefined, { role: 'r', roleWeights: new Map() });
  bind(m, a).cue({ patch: one(), ...(maybe && { loop: true }) });
  return [two, marked, moved];
}

/** A generic companion over any mix: the specs and options pass through as they are. */
function generic<I, O>(m: Mix<I, O>, spec: VoiceSpec<I, O>, opts: FadeOptions<I>) {
  const h = m.cue({ ...spec, name: 'generic' });
  h.fade(opts);
  return h;
}
