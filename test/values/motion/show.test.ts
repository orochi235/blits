import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { type Kind, play, type Show } from '../../../src/show.js';
import type { Handle, Mix, MixOptions } from '../../../src/types.js';
import { curve } from '../../../src/values/motion/easing/easing.js';
import { tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  a: number;
  b: number;
  c: number;
}
const K = kit<Pose>({ a: sum(), b: sum(), c: sum() });
interface Row {
  id: string;
}
type M = Mix<Row, Pose>;
const r = { id: 'r' };

/** Writes its phase to one channel, over the cue's length or its own. */
const ramp =
  (ch: keyof Pose, own = 100): Kind<Row, Pose> =>
  (_params, { length }) =>
    patch<Row, Pose>(length ?? own, (u) => ({ [ch]: u }) as Partial<Pose>, { writes: [ch] });

/** Writes `params.level` to one channel. */
const flat =
  (ch: keyof Pose, own = 100): Kind<Row, Pose> =>
  (params, { length }) =>
    patch<Row, Pose>(length ?? own, () => ({ [ch]: params.level ?? 1 }) as Partial<Pose>, {
      writes: [ch],
    });

const KINDS = {
  a: ramp('a'),
  b: ramp('b'),
  c: ramp('c'),
  fa: flat('a'),
  fb: flat('b'),
  fc: flat('c'),
};

const make = (opts: MixOptions = {}) => {
  const m = mix<Row, Pose>(K, opts);
  m.sync(0);
  return m;
};

const round = (v: number) => Math.round(v * 1000) / 1000;
const at = (m: M, t: number) => {
  m.sync(t);
  const p = m.probe(r);
  return [p.a, p.b, p.c].map(round);
};
const ahead = (m: M, t: number) => {
  const p = m.project(t).probe(r);
  return [p.a, p.b, p.c].map(round);
};

const marksOf = (m: M, name: string) =>
  Object.fromEntries(
    m
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .filter((e) => e.name === name)
      .map((e) => [e.mark, round(e.timestamp)]),
  );

const TIMES = [0, 50, 100, 150, 199, 250, 300, 360, 420, 500, 640, 800, 1000];

/** Every field a show carries, kind cues and an arc cue, anchored and not. */
const FULL: Show = {
  name: 'full',
  duration: 1000,
  cues: [
    { name: 'one', kind: 'a', start: 0, length: 300, fade: { in: 50, out: 100, ease: 'ease-in' } },
    {
      name: 'two',
      kind: 'fb',
      start: { after: 'one', by: -100 },
      length: 200,
      params: { level: 0.5 },
    },
    { kind: 'c', start: 400, end: 600, ease: { bezier: [0.3333, 0, 0.6667, 1] } },
    { kind: 'fa', start: 700, freeze: 'after', length: 100, muted: true },
    {
      name: 'arc',
      start: { with: 'two', by: 300 },
      enter: { kind: 'fb', length: 100 },
      active: [{ kind: 'fc' }, { kind: 'a', length: 80 }],
      exit: { kind: 'fb', params: { level: 0.25 } },
      hold: 200,
      blend: 40,
      fade: { in: 20 },
    },
  ],
};

describe('a show', () => {
  it('round-trips through JSON and plays the same after', () => {
    const copy = JSON.parse(JSON.stringify(FULL)) as Show;
    expect(copy).toEqual(FULL);
    const run = (show: Show) => {
      const m = make();
      play(m, show, KINDS);
      return TIMES.map((t) => ahead(m, t));
    };
    expect(run(copy)).toEqual(run(FULL));
  });

  it('puts each kind cue field on its voice', () => {
    const m = make();
    const seen: unknown[] = [];
    const h = play(m, FULL, {
      ...KINDS,
      fb: (params, input) => {
        seen.push([params, input.length]);
        return flat('b')(params, input);
      },
    });
    expect(h.cues.map((c) => c.length)).toEqual([1, 1, 1, 1, 1]);
    // name, start, length and fade: in at 50, out from 200 to 300.
    expect(marksOf(m, 'one')).toMatchObject({ start: 0, in: 50, out: 200, end: 300 });
    // params and the length the kind is handed; the arc's enter is handed its piece's.
    expect(seen).toEqual([
      [{ level: 0.5 }, 200],
      [{}, 100],
      [{ level: 0.25 }, undefined],
    ]);
    // fade.ease: 25 ms into a 50 ms ease-in.
    const easeIn = curve('ease-in');
    expect(ahead(m, 25)[0]).toBe(round((25 / 300) * easeIn(0.5)));
    // end: the third cue plays from 400 to 600, its phase through the bezier.
    expect(ahead(m, 450)[2]).toBe(round(curve({ bezier: [0.3333, 0, 0.6667, 1] })(0.25)));
    expect(ahead(m, 390)[2]).toBe(0);
    // freeze after, with no end of its own: the muted fourth still holds the show.
    expect(h.cues[3]?.[0]?.weight).toBe(0);
    at(m, 900);
    expect(h.cues[3]?.[0]?.state).toBe('frozen');
    expect(h.state).toBe('live');
  });

  it('starts a cue on an anchor, and ends it a length after', () => {
    const m = make();
    play(m, FULL, KINDS);
    // "two" starts 100 before "one" ends, and lasts 200.
    expect(marksOf(m, 'two')).toMatchObject({ start: 200, end: 400 });
    expect(ahead(m, 250)[1]).toBe(0.5);
    // `before`, and `all` over two, shift by the length too.
    const n = make();
    play(
      n,
      {
        cues: [
          { name: 'x', kind: 'a', start: 300, length: 100 },
          { name: 'y', kind: 'b', start: 100, length: 100 },
          { name: 'p', kind: 'c', start: { before: 'x', by: 50 }, length: 30 },
          { name: 'q', kind: 'c', start: { all: [{ after: 'x' }, { after: 'y' }] }, length: 70 },
        ],
      },
      KINDS,
    );
    expect(marksOf(n, 'p')).toMatchObject({ start: 250, end: 280 });
    expect(marksOf(n, 'q')).toMatchObject({ start: 400, end: 470 });
  });

  it('keeps a running cue’s derived length when its start anchor moves', () => {
    const m = make();
    const h = play(
      m,
      {
        cues: [
          { name: 'a', kind: 'fa', length: 1000 },
          {
            name: 'b',
            kind: 'fb',
            start: { after: 'a', by: -500 },
            length: 600,
            fade: { out: 100 },
          },
          { name: 'c', kind: 'fc', start: 500, end: { after: 'a', by: 100 } },
        ],
      },
      { ...KINDS, fc: flat('c', 2000) },
    );
    const b = () => m.describe().voices.find((v) => v.name === 'b');
    // Its end is a length from its start, not an anchor of its own that `a` moves.
    expect(b()).toMatchObject({ anchor: { start: { after: 'a', by: -500 } }, endLength: 600 });
    expect(b()?.anchor).not.toHaveProperty('end');
    at(m, 550);
    expect(h.cues[1]?.[0]?.state).toBe('live');
    expect(marksOf(m, 'b')).toMatchObject({ start: 500, end: 1100 });
    h.cues[0]?.[0]?.fade({ over: 50 });
    expect(at(m, 650)[2]).toBe(1);
    expect(marksOf(m, 'c')).toMatchObject({ end: 700 });
    expect(at(m, 800)).toEqual([0, 1, 0]);
    expect(marksOf(m, 'b')).toMatchObject({ start: 500, out: 1000, end: 1100 });
    expect(at(m, 1100)[1]).toBe(0);
  });

  it('plays an arc cue as the arc written by hand', () => {
    const fromShow = make();
    play(fromShow, { cues: [{ ...(FULL.cues[4] as Show['cues'][number]), start: 0 }] }, KINDS);
    const byHand = make();
    const owner = byHand.owns({});
    byHand.arc({
      owner,
      anchor: { start: 0 },
      name: 'arc',
      fade: { in: 20 },
      enter: { patch: flat('b')({}, { length: 100, cue: { kind: 'fb' } }) as never, duration: 100 },
      active: [
        { patch: flat('c')({}, { length: undefined, cue: { kind: 'fc' } }) as never },
        { patch: ramp('a')({}, { length: 80, cue: { kind: 'a' } }) as never, duration: 80 },
      ],
      exit: {
        patch: flat('b')({ level: 0.25 }, { length: undefined, cue: { kind: 'fb' } }) as never,
      },
      hold: 200,
      blend: 40,
    });
    const times = [0, 10, 80, 100, 120, 200, 290, 300, 320, 380, 420];
    expect(times.map((t) => ahead(fromShow, t))).toEqual(times.map((t) => ahead(byHand, t)));
    expect(marksOf(fromShow, 'arc')).toEqual(marksOf(byHand, 'arc'));
  });

  it('cues a muted cue at weight 0, and its handle unmutes it', () => {
    const m = make();
    const h = play(
      m,
      {
        cues: [
          { name: 'm', kind: 'fa', start: 0, length: 500, muted: true },
          { name: 'n', kind: 'fb', start: { after: 'm' }, length: 100 },
          { name: 'z', start: 0, muted: true, active: { kind: 'fc' }, hold: 500 },
        ],
      },
      KINDS,
    );
    expect(at(m, 100)).toEqual([0, 0, 0]);
    // Anchors to it still answer.
    expect(marksOf(m, 'n')).toMatchObject({ start: 500, end: 600 });
    (h.cues[0]?.[0] as Handle<Row>).weight = 1;
    (h.cues[2]?.[0] as Handle<Row>).weight = 1;
    expect(at(m, 200)).toEqual([1, 0, 1]);
  });

  it('seeks and reads ahead as the same mix scheduled by hand', () => {
    const opts = { history: { ms: 10_000, tape } };
    const fromShow = make(opts);
    play(fromShow, FULL, KINDS);
    const byHand = make(opts);
    const owner = byHand.owns({ name: 'full', fade: { out: 100 } });
    const fn = (k: Kind<Row, Pose>, params: Record<string, number>, length: number) =>
      k(params, { length, cue: { kind: '' } }) as never;
    byHand.cue({
      owner,
      name: 'one',
      patch: fn(ramp('a'), {}, 300),
      anchor: { start: 0, end: 300 },
      fade: { in: 50, out: 100, ease: 'ease-in' },
    });
    byHand.cue({
      owner,
      name: 'two',
      patch: fn(flat('b'), { level: 0.5 }, 200),
      anchor: { start: { after: 'one', by: -100 }, end: { after: 'one', by: 100 } },
    });
    const c = fn(ramp('c'), {}, 200) as ReturnType<typeof patch<Row, Pose>>;
    const ease = curve({ bezier: [0.3333, 0, 0.6667, 1] });
    byHand.cue({
      owner,
      patch: patch<Row, Pose>(200, (u, s, set) => c.at(ease(u), s, set), { writes: ['c'] }),
      anchor: { start: 400, end: 600 },
    });
    byHand.cue({
      owner,
      patch: fn(flat('a'), {}, 100),
      anchor: { start: 700 },
      freeze: 'after',
      weight: 0,
    });
    byHand.arc({
      owner,
      name: 'arc',
      anchor: { start: { with: 'two', by: 300 } },
      fade: { in: 20 },
      enter: { patch: fn(flat('b'), {}, 100), duration: 100 },
      active: [
        { patch: flat('c')({}, { length: undefined, cue: { kind: '' } }) as never },
        { patch: fn(ramp('a'), {}, 80), duration: 80 },
      ],
      exit: {
        patch: flat('b')({ level: 0.25 }, { length: undefined, cue: { kind: '' } }) as never,
      },
      hold: 200,
      blend: 40,
    });
    const both = (f: (m: M) => number[]) => [f(fromShow), f(byHand)];
    for (const t of TIMES) {
      const [a, b] = both((m) => at(m, t));
      expect(a, `play at ${t}`).toEqual(b);
    }
    for (const t of [640, 120, 360, 0, 900]) {
      for (const m of [fromShow, byHand]) m.seek(t);
      const [a, b] = both((m) => {
        const p = m.probe(r);
        return [p.a, p.b, p.c].map(round);
      });
      expect(a, `seek to ${t}`).toEqual(b);
      const [pa, pb] = both((m) => ahead(m, t + 130));
      expect(pa, `read ahead from ${t}`).toEqual(pb);
    }
  });

  it('refuses what it cannot play', () => {
    const m = make();
    const bad =
      (cue: object, kinds: Record<string, Kind<Row, Pose>> = KINDS) =>
      () =>
        play(m, { cues: [cue as Show['cues'][number]] }, kinds);
    expect(bad({ kind: 'nope' })).toThrow(/kind "nope", which kinds lacks/);
    expect(bad({ kind: 'toString' })).toThrow(/kind "toString", which kinds lacks/);
    expect(bad({ kind: 'a', length: 10, end: 20 })).toThrow(/a length or an end, not both/);
    expect(bad({ kind: 'a', hold: 10 })).toThrow(/"hold", which a kind cue does not take/);
    expect(bad({ active: { kind: 'a' }, length: 10 })).toThrow(/"length", which an arc cue/);
    expect(bad({ kind: 'a', lenght: 10 })).toThrow(/"lenght"/);
    expect(bad({ knd: 'a' })).toThrow(/names no kind, and no enter, active or exit/);
    expect(bad({ active: { kind: 'nope' } })).toThrow(/active 0 plays kind "nope"/);
    expect(bad({ kind: 'a', freeze: 'after', end: 50 })).toThrow(/takes no end/);
    expect(
      bad(
        { kind: 's', ease: 'ease-in' },
        { s: () => tween<Row, Pose>('a', { from: 0, to: 1, ms: 100 }) },
      ),
    ).toThrow(/a motion runs by its own laws/);
  });

  it('eases a keys patch through its remap, as a patch() patch', () => {
    const ramped = (): Kind<Row, Pose> => () =>
      keys<Row, Pose>(200, [
        { at: 0, delta: { a: 0 } },
        { at: 1, delta: { a: 1 } },
      ]);
    const m = make({ history: { ms: 1e9, every: 50, tape } });
    play(m, { cues: [{ kind: 'k', start: 0, ease: 'ease-in', freeze: 'after' }] }, { k: ramped() });
    const easeIn = curve('ease-in');
    expect(ahead(m, 50)[0]).toBe(round(easeIn(0.25)));
    expect(at(m, 100)[0]).toBe(round(easeIn(0.5)));
    expect(at(m, 150)[0]).toBe(round(easeIn(0.75)));
    m.seek(50);
    expect(round(m.probe(r).a)).toBe(round(easeIn(0.25)));
  });

  it('checks every cue before cueing any, and drops what a throwing kind left', () => {
    const m = make();
    const before = m.voices().length;
    expect(() =>
      play(m, { cues: [{ kind: 'fa', freeze: 'after' }, { kind: 'nope' }] }, KINDS),
    ).toThrow(/nope/);
    expect(m.voices().length).toBe(before);
    const n = make();
    expect(() =>
      play(
        n,
        { cues: [{ kind: 'fa', freeze: 'after' }, { kind: 'boom' }] },
        {
          ...KINDS,
          boom: () => {
            throw new Error('boom');
          },
        },
      ),
    ).toThrow('boom');
    expect(at(n, 50)).toEqual([0, 0, 0]);
  });

  it('drops what a throwing kind left while the mix’s reduce callback throws', () => {
    let lost = false;
    const m = make({
      reduce: () => {
        if (lost) throw new Error('no media query');
        return false;
      },
    });
    const plain = m.cue({ patch: patch(1000, () => ({ c: 1 }), { writes: ['c'] }) });
    expect(() =>
      play(
        m,
        { cues: [{ kind: 'long' }, { kind: 'boom' }] },
        {
          long: flat('a', 1000),
          boom: () => {
            lost = true;
            throw new Error('boom');
          },
        },
      ),
    ).toThrow('boom');
    // A drop at once has no length to ask about, so a voice's own goes through too.
    plain.fade({ over: 0 });
    lost = false;
    expect(at(m, 10)).toEqual([0, 0, 0]);
  });

  it('keeps the weight a kind gave a muted cue, for its unmute', () => {
    const m = make();
    const h = play(
      m,
      { cues: [{ kind: 'w', muted: true }] },
      {
        w: () => ({
          patch: flat('a')({}, { length: 1000, cue: { kind: 'w' } }) as never,
          weight: () => 0.25,
        }),
      },
    );
    expect(at(m, 10)[0]).toBe(0);
    (h.cues[0]?.[0] as Handle<Row>).weight = 1;
    expect(at(m, 20)[0]).toBe(0.25);
  });

  it('lets an arc kind extend its own voice to include a stagger', () => {
    const m = make();
    const h = play(
      m,
      { cues: [{ name: 'staggered', active: { kind: 'move' } }] },
      {
        move: () => ({
          patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }),
          stagger: () => 50,
          duration: 150,
        }),
      },
    );
    expect(h.cues[0]).toHaveLength(1);
    expect(marksOf(m, 'staggered').end).toBe(150);
  });

  it('names the layered cue once and returns the individual layers', () => {
    const m = make();
    const h = play(
      m,
      { cues: [{ name: 'two', kind: 'w', start: 0, length: 100 }] },
      {
        w: (_p, input) => [
          { patch: flat('a')({}, input) as never },
          { name: 'two', patch: flat('b')({ level: 0.5 }, input) as never },
        ],
      },
    );
    expect(h.cues[0]).toHaveLength(2);
    expect(m.describe().voices.find((v) => v.name === 'two')?.endLayers).toEqual(
      h.cues[0]?.map((v) => v.id),
    );
    expect(at(m, 50)).toEqual([1, 0.5, 0]);
    expect(m.marks(0, 1000).filter((k) => k.name === 'two' && k.mark === 'start')).toHaveLength(1);
  });

  it('counts only real layers toward the show playing backward', async () => {
    const m = make();
    const show = play(
      m,
      { cues: [{ name: 'two', kind: 'w', start: 100 }] },
      {
        w: () => [
          { patch: patch<Row, Pose>(500, () => ({ a: 1 }), { writes: ['a'] }) },
          {
            patch: patch<Row, Pose>(500, () => ({ b: 1 }), { writes: ['b'] }),
            stagger: () => -100,
            subjects: [r],
          },
        ],
      },
    );
    let played: boolean | undefined;
    void show.played.then((value) => {
      played = value;
    });
    at(m, 250);
    show.rate = -1;
    at(m, 400);
    await Promise.resolve();
    expect(played).toBeUndefined();
    at(m, 500);
    await Promise.resolve();
    expect(played).toBe(true);
  });

  it('anchors to the first layer by name and to the layered cue by its marks', () => {
    const m = make({ history: { ms: 1000 } });
    play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layered', fade: { in: 100 } },
          { name: 'first', start: { with: 'fill' }, kind: 'fc' },
          { name: 'ready', start: { of: 'intro', mark: 'in' }, kind: 'fc' },
          { name: 'beat', start: { of: 'intro', mark: 'beat' }, kind: 'fc' },
        ],
      },
      {
        ...KINDS,
        layered: () => [
          {
            name: 'fill',
            patch: patch<Row, Pose>(200, () => ({ a: 1 }), { writes: ['a'] }),
            rate: 0.5,
            marks: { beat: 30 },
          },
          {
            name: 'rim',
            patch: patch<Row, Pose>(200, () => ({ b: 1 }), { writes: ['b'] }),
            marks: { beat: 25 },
          },
        ],
      },
    );
    at(m, 0);
    at(m, 110);
    expect(marksOf(m, 'first').start).toBe(0);
    expect(marksOf(m, 'intro').in).toBe(100);
    expect(marksOf(m, 'ready').start).toBe(100);
    expect(marksOf(m, 'beat').start).toBe(60);
    expect(marksOf(m, 'intro').beat).toBe(60);
    at(m, 250);
    expect(marksOf(m, 'intro').beat).toBe(60);
  });

  it.each([
    ['layered, before it', 'bridge', false],
    ['layered, after it', 'bridge', true],
    ['unnamed, before it', undefined, false],
    ['unnamed, after it', undefined, true],
  ])('anchors to a cue by name over a voice of another cue named so: %s', (_, name, after) => {
    const m = make();
    const clash = { ...(name && { name }), kind: 'clash', length: 300 };
    const intro = { name: 'intro', kind: 'a', length: 100 };
    play(
      m,
      {
        cues: [
          ...(after ? [intro, clash] : [clash, intro]),
          { name: 'next', kind: 'c', start: { after: 'intro' } },
        ],
      },
      {
        ...KINDS,
        clash: (p, input) => {
          const own = { name: 'intro', patch: flat('b')(p, input) as never };
          return name === undefined ? own : [own, { patch: flat('b')(p, input) as never }];
        },
      },
    );
    at(m, 0);
    expect(marksOf(m, 'next').start).toBe(100);
  });

  it('takes a cue’s name off an arc’s piece, and leaves it any other', () => {
    const m = make();
    const voice = (name: string, ch: keyof Pose) => ({ name, patch: flat(ch)({}, {} as never) });
    const made = { title: voice('title', 'a'), later: voice('later', 'a'), own: voice('own', 'a') };
    play(
      m,
      {
        cues: [
          {
            name: 'title',
            enter: { kind: 'later' },
            active: { kind: 'title' },
            exit: { kind: 'own' },
          },
          { name: 'later', kind: 'fb', start: 50 },
        ],
      },
      {
        fb: flat('b'),
        title: () => made.title,
        later: () => made.later,
        own: () => made.own,
      } as never,
    );
    expect(m.describe().voices.flatMap((v) => v.name ?? [])).toEqual(['title', 'own', 'later']);
    // The factory's own object is left as it made it.
    expect(made.title.name).toBe('title');
  });

  it('puts every cue on the score the show is played on', () => {
    const played = (score?: string) => {
      const m = make();
      const heard: string[] = [];
      m.book({
        clock: () => m.now,
        ahead: 1000,
        late: 0,
        ...(score !== undefined && { score }),
        take: (i) => {
          if ('hit' in i) heard.push(i.event as string);
          return undefined;
        },
      });
      const one = (ch: keyof Pose) => patch<Row, Pose>(100, () => ({ [ch]: 1 }), { writes: [ch] });
      play(
        m,
        {
          cues: [
            { name: 'plain', kind: 'hits', start: 100 },
            { name: 'pair', kind: 'pair', start: { after: 'plain' } },
            { name: 'arc', active: { kind: 'one', length: 100 }, start: { after: 'pair' } },
            { name: 'last', kind: 'one', start: { after: 'arc' } },
          ],
        },
        {
          one: () => one('a'),
          hits: () => ({ patch: one('a'), hits: [{ at: 50, event: 'tick' }] }),
          pair: () => [{ patch: one('a') }, { patch: one('b') }],
        },
        score === undefined ? {} : { score },
      );
      const starts = ['plain', 'pair', 'arc', 'last'].map((name) => {
        const h = m.cue({
          patch: one('c'),
          anchor: { start: { with: score === undefined ? name : { score, name } } },
        });
        return () =>
          m.marks(0, 1000).find((k) => k.voice === h.id && k.mark === 'start')?.timestamp;
      });
      m.sync(10);
      return {
        starts: starts.map((s) => s()),
        heard,
        scores: m.describe().voices.map((v) => v.score),
      };
    };
    const main = played('main');
    expect(main.starts).toEqual([100, 200, 300, 400]);
    expect(main.heard).toEqual(['tick']);
    // The show's own voices, and not the four that follow it.
    expect(main.scores.filter((s) => s === 'main')).toHaveLength(main.scores.length - 4);
    const bare = played();
    expect(bare.heard).toEqual(['tick']);
    expect(bare.scores.every((s) => s === undefined)).toBe(true);
  });

  it('answers to a lone layer’s own name beside its cue’s, and again after a seek back', () => {
    const m = make({ history: { ms: 1000, tape } });
    const h = play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'one', start: 100, fade: { in: 50 } },
          { name: 'byLayer', kind: 'fb', start: { with: 'fill', by: 20 } },
          { name: 'byCue', kind: 'fc', start: { with: 'intro', by: 20 } },
          { name: 'plain', kind: 'fc', start: 400 },
        ],
      },
      { ...KINDS, one: (p, input) => ({ name: 'fill', patch: flat('a')(p, input) as never }) },
    );
    expect(h.cues[0]).toHaveLength(1);
    // Only the cue whose voice is named takes a boundary: its owner, four voices and that one.
    expect(m.describe().voices).toHaveLength(6);
    const read = () => {
      const poses = [50, 90, 110, 130, 190, 230].map((t) => at(m, t));
      return { poses, fill: marksOf(m, 'fill'), intro: marksOf(m, 'intro') };
    };
    const first = read();
    expect(first.poses[3]).toEqual([round(0.6), 1, 1]);
    expect(first.intro).toEqual(first.fill);
    expect(first.intro).toMatchObject({ start: 100, in: 150, end: 200 });
    m.seek(50);
    expect(read()).toEqual(first);
  });

  it('anchors after the longest layer of a named kind cue', () => {
    const m = make();
    play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layered' },
          { kind: 'fc', start: { after: 'intro' } },
        ],
      },
      {
        ...KINDS,
        layered: () => [
          { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) },
          { patch: patch<Row, Pose>(500, () => ({ b: 1 }), { writes: ['b'] }) },
        ],
      },
    );
    expect(at(m, 150)).toEqual([0, 1, 0]);
    expect(ahead(m, 490)).toEqual([0, 1, 0]);
    expect(marksOf(m, 'intro').end).toBe(500);
    expect(at(m, 510)).toEqual([0, 0, 1]);
  });

  it('answers a layered cue’s out and coast with its last layer’s', () => {
    for (const history of [undefined, { ms: 5000, tape }]) {
      const m = make({ history });
      const show = play(
        m,
        {
          cues: [
            { name: 'intro', kind: 'layered', length: 500, fade: { out: 100 } },
            { kind: 'fc', start: { of: 'intro', mark: 'out' }, length: 1000 },
          ],
        },
        {
          ...KINDS,
          layered: () => [
            { patch: patch<Row, Pose>(1000, () => ({ a: 1 }), { writes: ['a'] }) },
            { patch: patch<Row, Pose>(300, () => ({ b: 1 }), { writes: ['b'] }) },
          ],
        },
      );
      expect(marksOf(m, 'intro')).toMatchObject({ out: 400, end: 500 });
      // The first layer fades before its pass ends, so the cue never coasts.
      expect(marksOf(m, 'intro').coast).toBeUndefined();
      at(m, 300);
      // Its long layer faded early, it follows, though the short one has left.
      show.cues[0]?.[0]?.fade({ at: 350 });
      expect(marksOf(m, 'intro').out).toBe(350);
      at(m, 420);
      expect(marksOf(m, 'intro')).toMatchObject({ out: 350, end: 450 });
      expect(ahead(m, 430)[2]).toBe(1);
      expect(at(m, 460)).toEqual([0, 0, 1]);
    }
  });

  it('has played once every layer of a named cue has, and again after a seek back', async () => {
    const m = make({ history: { ms: 5000, tape } });
    const show = play(
      m,
      { cues: [{ name: 'intro', kind: 'layered', fade: { out: 100 } }] },
      {
        layered: () => [
          { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) },
          { patch: patch<Row, Pose>(300, () => ({ b: 1 }), { writes: ['b'] }) },
        ],
      },
    );
    const coast = () =>
      m.marks(-1e9, 1e9).find((k) => k.voice === show.id && k.mark === 'coast')?.timestamp;
    for (const t of [200, 450, 500]) at(m, t);
    expect(await show.played).toBe(true);
    expect(coast()).toBe(300);
    m.seek(50);
    for (const t of [600, 900, 1000]) at(m, t);
    expect(await show.played).toBe(true);
    expect(coast()).toBe(750);
  });

  it('coasts a layered cue once its last layer has played', () => {
    const m = make({ history: { ms: 5000, tape } });
    const layered: Kind<Row, Pose> = () => [
      { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) },
      {
        patch: patch<Row, Pose>(300, () => ({ b: 1 }), { writes: ['b'] }),
      },
    ];
    play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layered', freeze: 'after' },
          { kind: 'fc', start: { of: 'intro', mark: 'coast' } },
        ],
      },
      { ...KINDS, layered },
    );
    expect(marksOf(m, 'intro')).toMatchObject({ coast: 300 });
    expect(marksOf(m, 'intro').out).toBeUndefined();
    at(m, 200);
    expect(marksOf(m, 'intro').coast).toBe(300);
    expect(at(m, 350)).toEqual([1, 1, 1]);
    // The host's clock is 300 ms ahead of the mix's from here.
    m.seek(50);
    expect(marksOf(m, 'intro').coast).toBe(600);
    expect(at(m, 360)).toEqual([1, 1, 0]);
    expect(at(m, 610)).toEqual([1, 1, 1]);
  });

  it('follows a layer whose end moves after its cue was placed', () => {
    const m = make({ history: { ms: 100, tape } });
    const show = play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layered' },
          { kind: 'fc', start: { after: 'intro' } },
        ],
      },
      {
        ...KINDS,
        layered: () => [
          { patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }) },
          { patch: patch<Row, Pose>(Infinity, () => ({ b: 1 }), { writes: ['b'] }) },
        ],
      },
    );
    expect(at(m, 150)).toEqual([0, 1, 0]);
    expect(at(m, 300)).toEqual([0, 1, 0]);
    expect(marksOf(m, 'intro').end).toBeUndefined();
    show.cues[0]?.[1]?.fade({ over: 50 });
    m.sync(310);
    expect(marksOf(m, 'intro').end).toBe(350);
    expect(ahead(m, 360)).toEqual([0, 0, 1]);
    expect(at(m, 360)).toEqual([0, 0, 1]);
  });

  it('fades the whole show out over its longest fade.out', () => {
    const m = make();
    const h = play(
      m,
      {
        cues: [
          { kind: 'fa', start: 0, length: 5000, fade: { out: 400 } },
          { kind: 'fb', start: 0, length: 5000, fade: { out: 200 } },
        ],
      },
      KINDS,
    );
    at(m, 100);
    h.fade();
    expect(at(m, 300)).toEqual([0.5, 0.5, 0]);
    expect(h.state).toBe('fading');
    at(m, 600);
    expect(h.state).toBe('done');
  });

  it('fades out a length after an any start while one of its members is still pending', () => {
    const m = make();
    play(
      m,
      {
        cues: [
          { name: 'x', kind: 'fb', start: 100, length: 50 },
          {
            kind: 'fa',
            start: { any: [{ with: 'x' }, { with: 'never' }] },
            length: 200,
            fade: { out: 50 },
          },
        ],
      },
      KINDS,
    );
    expect(at(m, 200)[0]).toBe(1);
    const fading = at(m, 275)[0] as number;
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(1);
    expect(at(m, 310)[0]).toBe(0);
  });

  it('measures a length from the selected next start while the cue is pending', () => {
    const m = make({ history: { ms: 5000, tape } });
    m.announce('beat', { at: 75, score: 'clock' });
    m.announce('beat', { at: 150, score: 'clock' });
    m.sync(100);
    play(
      m,
      {
        cues: [
          {
            name: 'clip',
            kind: 'fa',
            start: { before: { name: 'beat', score: 'clock', resolver: 'next' }, by: 100 },
            length: 40,
          },
        ],
      },
      KINDS,
      { start: 0 },
    );
    expect(marksOf(m, 'clip')).toMatchObject({ start: 50, end: 90 });
  });

  it('plays a numeric end before its start as an instant, as an anchored one', () => {
    const m = make();
    play(m, { cues: [{ name: 'back', kind: 'a', start: 100, end: 50 }] }, KINDS);
    expect(marksOf(m, 'back')).toMatchObject({ start: 100, end: 100 });
  });

  it('holds the enter through an arc whose active is empty, as one with no active', () => {
    const arc = (more: object) =>
      ({
        name: 'arc',
        enter: { kind: 'fb', length: 100 },
        hold: 1000,
        ...more,
      }) as Show['cues'][number];
    const empty = make();
    play(empty, { cues: [arc({ active: [] })] }, KINDS);
    const none = make();
    play(none, { cues: [arc({})] }, KINDS);
    expect(ahead(empty, 500)).toEqual([0, 1, 0]);
    expect(ahead(empty, 500)).toEqual(ahead(none, 500));
  });

  it("hands back an arc cue's handle with its release", () => {
    const m = make();
    const h = play(
      m,
      { cues: [{ active: { kind: 'fb' }, exit: { kind: 'fc', length: 100 }, hold: 'open' }] },
      KINDS,
    );
    at(m, 50);
    const arc = h.cues[0]?.[0];
    if (arc === undefined || !('release' in arc)) throw new Error('no arc handle');
    arc.release();
    expect(at(m, 100)).toEqual([0, 0, 1]);
  });

  it('plays an endless patch with ease at phase zero', () => {
    const m = make();
    play(
      m,
      { cues: [{ kind: 'endless', ease: 'ease-in' }] },
      {
        endless: () => patch<Row, Pose>(Infinity, (u) => ({ a: 1 + u }), { writes: ['a'] }),
      },
    );
    expect(at(m, 500)).toEqual([1, 0, 0]);
  });

  it('accepts explicitly absent arc fields in a kind cue', () => {
    const m = make();
    play(m, { cues: [{ kind: 'fa', enter: undefined, hold: undefined }] }, KINDS);
    expect(at(m, 50)[0]).toBe(1);
  });

  it('cuts a motion at the show cue length under an explicit after freeze', () => {
    const m = make();
    play(
      m,
      { cues: [{ kind: 'move', length: 100, freeze: 'after' }] },
      { move: () => tween<Row, Pose>('a', { from: 0, to: 1, ms: 500 }) },
    );
    expect(at(m, 50)[0]).toBeGreaterThan(0);
    expect(at(m, 150)[0]).toBe(0);
  });

  it('allows a kind to leave its score explicitly undefined', () => {
    const m = make();
    play(
      m,
      { cues: [{ kind: 'ambient' }] },
      {
        ambient: () => ({
          patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }),
          score: undefined,
        }),
      },
    );
    expect(at(m, 50)).toEqual([1, 0, 0]);
  });

  it('refuses a replacement from a kind before sending its voice to the engine', () => {
    const m = make();
    const motion = tween<Row, Pose>('a', { from: 0, to: 1, ms: 100 });
    expect(() =>
      play(
        m,
        { cues: [{ kind: 'move' }] },
        {
          move: () => ({ patch: motion, replaces: 'drag' }) as never,
        },
      ),
    ).toThrow(/kind "move" supplied replaces/);
  });

  it('lets a kind cue keep its last frame under the show freeze', () => {
    const m = make();
    play(m, { cues: [{ kind: 'a', length: 100 }] }, KINDS, { freeze: 'after' });
    expect(at(m, 80)).toEqual([0.8, 0, 0]);
    expect(at(m, 150)).toEqual([1, 0, 0]);
  });

  it.each([1, 2])('lets a cue keep its last frame under a freeze %s owners up', (deep) => {
    const m = make({ history: { ms: 1000, tape } });
    let owner = m.owns({ freeze: 'after' });
    for (let i = 1; i < deep; i++) owner = m.owns({ owner });
    // Its patch runs past the cue's length, so an end placed there would cut it.
    const kinds = { long: () => ramp('a', 200)({}, { length: undefined } as never) };
    play(m, { cues: [{ kind: 'long', length: 100 }] }, kinds, { owner });
    play(m, { cues: [{ kind: 'fb', length: 100 }] }, KINDS, { owner, freeze: 'before' });
    expect(at(m, 50)).toEqual([0.25, 1, 0]);
    // The second show's own freeze stands over the owner's, so its cue ends.
    expect(at(m, 150)).toEqual([0.75, 0, 0]);
    expect(at(m, 300)).toEqual([1, 0, 0]);
    m.seek(50);
    expect([m.probe(r).a, m.probe(r).b]).toEqual([0.25, 1]);
    m.seek(300);
    expect([m.probe(r).a, m.probe(r).b]).toEqual([1, 0]);
  });

  it('refuses an engine handle that cannot carry cues before playing its children', () => {
    const m = make();
    const owns = m.owns.bind(m);
    m.owns = (spec) => Object.preventExtensions(owns(spec));
    const cue = m.cue.bind(m);
    let called = false;
    m.cue = (spec: Parameters<typeof m.cue>[0]) => {
      called = true;
      return cue(spec);
    };
    expect(() => play(m, { cues: [{ kind: 'fa' }] }, KINDS)).toThrow(TypeError);
    expect(called).toBe(false);
    expect(at(m, 10)).toEqual([0, 0, 0]);
  });

  it('drops a show with no cues as it plays it', () => {
    const m = make();
    const h = play(m, { cues: [] }, KINDS);
    at(m, 10);
    expect(h.state).toBe('done');
  });
});

it.each([false, true])(
  'dates a layered cue’s end on the mix clock while paused (history %s)',
  (history) => {
    const m = make(history ? { history: { ms: 5000, tape } } : {});
    const show = play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layered' },
          { kind: 'fc', start: { after: 'intro' } },
        ],
      },
      {
        ...KINDS,
        layered: () => [
          { patch: patch<Row, Pose>(500, () => ({ a: 1 }), { writes: ['a'] }) },
          { patch: patch<Row, Pose>(500, () => ({ b: 1 }), { writes: ['b'] }) },
        ],
      },
    );
    at(m, 100);
    show.rate = 0;
    show.cues[0][0]?.fade({ at: 150, over: 30 });
    show.cues[0][1]?.fade({ at: 160, over: 60 });
    expect(marksOf(m, 'intro').end).toBe(220);
    at(m, 190);
    expect(marksOf(m, 'intro').end).toBe(220);
    expect(at(m, 200)[2]).toBe(0);
    expect(at(m, 230)[2]).toBe(1);
  },
);

it.each([false, true])(
  'matches a named show cue by one layer’s selectors (history %s)',
  (history) => {
    const m = make(history ? { history: { ms: 5000, tape } } : {});
    play(
      m,
      {
        cues: [
          { name: 'intro', kind: 'layers' },
          { kind: 'fc', start: { after: { name: 'intro', tag: 'title', writes: 'a' } } },
          { kind: 'fb', start: { after: { name: 'intro', tag: 'title', writes: 'b' } } },
        ],
      },
      {
        ...KINDS,
        layers: () => [
          {
            name: 'title-layer',
            tags: ['title'],
            patch: patch<Row, Pose>(100, () => ({ a: 1 }), { writes: ['a'] }),
          },
          { patch: patch<Row, Pose>(200, () => ({ b: 1 }), { writes: ['b'] }) },
        ],
      },
      { score: 'show' },
    );
    expect(at(m, 150)).toEqual([0, 1, 0]);
    expect(at(m, 210)).toEqual([0, 0, 1]);
  },
);

it.each([false, true])('answers arc piece names within a show (history %s)', (history) => {
  const m = make(history ? { history: { ms: 5000, tape } } : {});
  const show = play(
    m,
    {
      cues: [
        { name: 'title', enter: { kind: 'rise' } },
        { kind: 'fc', start: { after: 'rise' }, length: 300 },
        { kind: 'fa', length: 1000 },
      ],
    },
    {
      ...KINDS,
      rise: () => ({
        name: 'rise',
        patch: patch<Row, Pose>(100, () => ({ b: 1 }), { writes: ['b'] }),
      }),
    },
    { rate: 2 },
  );
  expect(at(m, 40)[2]).toBe(0);
  expect(at(m, 60)[2]).toBe(1);
  const late = m.cue({
    owner: show,
    patch: patch<Row, Pose>(100, () => ({ b: 2 }), { writes: ['b'] }),
    anchor: { start: { after: 'rise' } },
  });
  expect(m.timing(late).plays?.from).toBe(50);
});

it.each([false, true])(
  'bounds scored departures across repeated layered shows (history %s)',
  (history) => {
    const m = make(history ? { history: { ms: 30, tape } } : {});
    const scene = { cues: [{ name: 'title', kind: 'layers' }] };
    const kinds = {
      layers: () => [
        { name: 'short', patch: patch<Row, Pose>(10, () => ({ a: 1 }), { writes: ['a'] }) },
        { name: 'long', patch: patch<Row, Pose>(50, () => ({ b: 1 }), { writes: ['b'] }) },
      ],
    };
    for (let t = 0; t < 2000; t += 100) {
      play(m, scene, kinds, { score: 'shared' });
      at(m, t + 30);
      expect(marksOf(m, 'title').end).toBe(t + 50);
      at(m, t + 85);
      at(m, t + 100);
    }
    expect((m as Mixer<Row, Pose>).departed.all.size).toBeLessThan(12);
  },
);

it.each([false, true])(
  'checks cycles through a custom mark on the second layer (swapped=%s)',
  (swapped) => {
    const m = make();
    const a = { name: 'a', kind: 'layered', start: { after: 'b' } };
    const b = { name: 'b', kind: 'fc', start: { of: 'a', mark: 'beat' } };
    expect(() =>
      play(
        m,
        { cues: swapped ? [b, a] : [a, b] },
        {
          ...KINDS,
          layered: () => [
            { patch: patch<Row, Pose>(200, () => ({ a: 1 }), { writes: ['a'] }) },
            {
              patch: patch<Row, Pose>(200, () => ({ b: 1 }), { writes: ['b'] }),
              marks: { beat: 30 },
            },
          ],
        },
      ),
    ).toThrow(/itself/);
  },
);

it.each([false, true])('reads a skipped custom mark on its layer clock (short=%s)', (short) => {
  const m = make();
  const owner = play(
    m,
    { cues: [{ name: 'pair', kind: 'layered', start: short ? 0 : 50 }] },
    {
      layered: () => [
        {
          patch: patch<Row, Pose>(short ? 280 : 1000, () => ({ a: 1 }), { writes: ['a'] }),
          rate: short ? 1 : 2,
          marks: { hit: short ? 250 : 120 },
        },
        { patch: patch<Row, Pose>(1000, () => ({ b: 1 }), { writes: ['b'] }) },
      ],
    },
  );
  m.sync(short ? 200 : 100);
  owner.seek(short ? 300 : 200);
  m.sync(short ? 200 : 100);
  m.cue({
    owner,
    name: 'following',
    patch: patch<Row, Pose>(1000, () => ({ c: 1 }), { writes: ['c'] }),
    anchor: { start: { of: 'pair', mark: 'hit', by: 200 } },
  });
  expect(marksOf(m, 'following').start).toBe(short ? 350 : 210);
});
