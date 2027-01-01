import { describe, expect, expectTypeOf, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { type Cue, type Kind, play, type Show } from '../../../src/show.js';
import type { Anchor, ArcSpec } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  a: number;
}
interface Row {
  id: string;
}
const K = kit<Pose>({ a: sum() });

const make = () => {
  const m = mix<Row, Pose>(K, { name: 'show-check' });
  m.sync(0);
  m.sync(16);
  return m;
};

/** A kind that counts each call, as one handing out sequence numbers would. */
const counting = () => {
  const made = { calls: 0 };
  const kind: Kind<Row, Pose> = (_params, { length }) => {
    made.calls++;
    return patch<Row, Pose>(length ?? 100, (u) => ({ a: u }), { writes: ['a'] });
  };
  return { made, kind };
};

it('accepts a remapped arc part and rejects a remap on the arc itself', () => {
  const active = { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) };
  const remap = { curve: 'linear' } as const;
  expectTypeOf({ active: { ...active, remap } }).toMatchTypeOf<ArcSpec<Row, Pose>>();
  expectTypeOf({ active, remap }).not.toMatchTypeOf<ArcSpec<Row, Pose>>();
});

it('treats anchor selectors as mutually exclusive, including spreads', () => {
  const after = { after: 'intro' };
  expectTypeOf(after).toMatchTypeOf<Anchor>();
  expectTypeOf({ all: [after] }).toMatchTypeOf<Anchor>();
  expectTypeOf({ ...after, with: 'chorus' }).not.toMatchTypeOf<Anchor>();
  expectTypeOf({ with: 'intro', any: [{ with: 'fallback' }] }).not.toMatchTypeOf<Anchor>();
});

it('rejects freeze carried into an arc through an owner spec', () => {
  const extras = { freeze: 'after' } as const;
  const active = { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) };
  expectTypeOf({ ...extras, active }).not.toMatchTypeOf<ArcSpec<Row, Pose>>();
});

it('checks cue variants even when a cue is assigned from a variable', () => {
  const kind = { kind: 'k', length: 100 };
  const arc = { active: { kind: 'k' }, hold: 50 };
  expectTypeOf(kind).toMatchTypeOf<Cue>();
  expectTypeOf(arc).toMatchTypeOf<Cue>();
  expectTypeOf({ ...kind, ...arc }).not.toMatchTypeOf<Cue>();
  expectTypeOf({ ...arc, params: { level: 1 } }).not.toMatchTypeOf<Cue>();
});

describe('play checks a show before cueing any of it', () => {
  it('pinpoints a nonfinite parameter before any kind runs', () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      const m = make();
      const { made, kind } = counting();
      const params = { limits: [{ upper: value }] };
      const message = /cue 1 (?:.*)params\["limits"\]\[0\]\["upper"\] must be finite/;
      for (const bad of [{ kind: 'k', params }, { active: { kind: 'k', params } }]) {
        expect(() => play(m, { cues: [{ kind: 'k' }, bad] }, { k: kind })).toThrow(RangeError);
        expect(() => play(m, { cues: [{ kind: 'k' }, bad] }, { k: kind })).toThrow(message);
        expect(made.calls).toBe(0);
      }
    }
  });

  it('passes negative zero through to the kind', () => {
    const m = make();
    const { kind } = counting();
    play(
      m,
      { cues: [{ kind: 'k', params: { value: -0 } }] },
      {
        k: (params, input) => {
          expect(Object.is(params.value, -0)).toBe(true);
          return kind(params, input);
        },
      },
    );
  });

  it('refuses a bad length before calling any kind', () => {
    for (const bad of [
      { kind: 'k', length: -1 },
      { kind: 'k', start: 0, end: Number.NaN },
      { active: { kind: 'k', length: -1 } },
    ]) {
      const m = make();
      const { made, kind } = counting();
      const show = { cues: [{ kind: 'k' }, bad] } as Show;
      expect(() => play(m, show, { k: kind })).toThrow(/lasts 0 ms or more/);
      expect(made.calls).toBe(0);
    }
  });

  it('refuses an arc cue whose parts are all empty, as one with none', () => {
    const m = make();
    const { kind } = counting();
    const show = { cues: [{ active: [], hold: 'open' }] } as Show;
    expect(() => play(m, show, { k: kind })).toThrow(/names no kind, and no enter, active or exit/);
    expect(m.voices()).toHaveLength(0);
  });
});

it.each([{ kind: 'music' }, { active: { kind: 'music' } }])(
  'refuses a score returned by a kind for %o',
  (cue) => {
    const m = make();
    const { kind } = counting();
    const music = (...args: Parameters<Kind<Row, Pose>>) => ({
      patch: kind(...args) as never,
      score: 'music',
    });
    expectTypeOf(music).not.toMatchTypeOf<Kind<Row, Pose>>();
    const untyped = music as unknown as Kind<Row, Pose>;
    expect(() => play(m, { cues: [{ name: 'intro', ...cue }] }, { music: untyped })).toThrow(
      /intro.*kind "music".*score/,
    );
  },
);

describe('play as one host call', () => {
  it('wakes onWake listeners once, with every cue of the show in place', () => {
    const m = make();
    const { kind } = counting();
    const seen: number[] = [];
    m.onWake(() => seen.push(m.voices().length));
    play(m, { cues: [{ kind: 'k' }, { kind: 'k' }] }, { k: kind });
    expect(seen).toEqual([m.voices().length]);
    expect(m.voices().length).toBeGreaterThanOrEqual(2);
  });
});

it.each([{ start: { all: [] } }, { fade: { in: 100, ou: 200 } }])(
  'checks nested cue data before calling any kind (%o)',
  (fields) => {
    for (const cue of [
      { kind: 'k', ...fields },
      { active: { kind: 'k' }, ...fields },
    ]) {
      const m = make();
      const { made, kind } = counting();
      expect(() => play(m, { cues: [{ kind: 'k' }, cue] }, { k: kind })).toThrow(/cue 1/);
      expect(made.calls).toBe(0);
      expect(m.voices()).toHaveLength(0);
    }
  },
);

it('drops a failed show even when its owner has a scheduled fade', () => {
  const m = make();
  const { kind } = counting();
  const error = new Error('factory failed');
  expect(() =>
    play(
      m,
      { cues: [{ kind: 'k' }, { kind: 'fail' }] },
      {
        k: kind,
        fail: () => {
          m.voices('show-owner')[0]?.fade({ at: 100, over: 50 });
          throw error;
        },
      },
      { tags: ['show-owner'] },
    ),
  ).toThrow(error);
  expect(m.voices()).toHaveLength(0);
});

it.each([0, 1, 2])('refuses a patch end with after freeze %i owners up', (depth) => {
  const m = make();
  const { kind } = counting();
  let owner = depth > 0 ? m.owns({ freeze: 'both' }) : undefined;
  if (depth > 1) owner = m.owns({ owner });
  const spec = owner === undefined ? { freeze: 'after' as const } : { owner };
  expect(() => play(m, { cues: [{ kind: 'k', end: 50 }] }, { k: kind }, spec)).toThrow(
    /cue 0.*takes no end/,
  );
  expect(() =>
    play(m, { cues: [{ kind: 'k', end: 50, freeze: 'before' }] }, { k: kind }, spec),
  ).not.toThrow();
});

it('keeps arc handles at their show cue positions', () => {
  const m = make();
  const { kind } = counting();
  const kinds = { k: kind };
  const inline = play(m, { cues: [{ kind: 'k' }, { active: { kind: 'k' }, hold: 'open' }] }, kinds);
  expectTypeOf(inline.cues[0]).toEqualTypeOf<
    readonly import('../../../src/types.js').Handle<Row>[]
  >();
  expectTypeOf(inline.cues[1]).toEqualTypeOf<
    readonly [import('../../../src/types.js').ArcHandle<Row>]
  >();
  inline.cues[1][0].release();
  const literal = { cues: [{ active: { kind: 'k' }, hold: 'open' }] } as const satisfies Show;
  play(m, literal, kinds).cues[0][0].release();
  const data: Show = literal;
  expectTypeOf(play(m, data, kinds)).toEqualTypeOf<
    import('../../../src/show.js').ShowHandle<Row>
  >();
  expectTypeOf(play<Row, Pose>(m, literal, kinds)).toEqualTypeOf<
    import('../../../src/show.js').ShowHandle<Row>
  >();
});
