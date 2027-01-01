import { glide, keys, mix, patch, spring, toHex, tween, watched, wave } from '@msb235/blits';
import { close, compile, mixOptionsOf } from '@pg/blits/compile';
import type { PatchSource, Stop, Voice } from '@pg/blits/composition';
import { compileNumberSignal } from '@pg/blits/expr';
import { FRAME } from '@pg/blits/frame';
import { KIT, kitOf, type Mixed } from '@pg/blits/kit';
import { load } from '@pg/blits/load';
import { placedOf } from '@pg/blits/placed';
import { Player } from '@pg/blits/player';
import { Pointer } from '@pg/blits/pointer';
import { mixedStop, specOf } from '@pg/blits/spec';
import type { Subject } from '@pg/blits/stage';
import { describe, expect, it } from 'vitest';
import { carried } from '../../../src/engine/mix/signals/around';
import { comp, play, same, subjects, voice } from './helpers';

describe('mixOptionsOf', () => {
  it('steps every frame by default, and passes each setting a composition makes', () => {
    expect(mixOptionsOf()).toEqual({ stepMs: FRAME });
    expect(mixOptionsOf({ stepMs: 'off', maxDt: 40, reduce: true, lanes: false })).toEqual({
      maxDt: 40,
      reduce: true,
      lanes: false,
    });
    expect(mixOptionsOf({ stepMs: 5 })).toEqual({ stepMs: 5 });
  });
});

describe('kitOf', () => {
  it('makes the default kit with no rules, and each channel a rule names', () => {
    const kinds = (k: typeof KIT) =>
      Object.fromEntries(Object.entries(k).map(([c, ch]) => [c, ch.kind]));
    expect(kinds(kitOf())).toEqual({
      offset: 'vec(2, sum)',
      turn: 'sum',
      scale: 'mul',
      color: 'ink(last)',
      opacity: 'mul[0, 1]',
      glow: 'max',
    });
    const k = kitOf({
      scale: { rule: 'sum', bounds: [0, 3] },
      color: { rule: 'average', type: 'color' },
    });
    expect(kinds(k)).toMatchObject({ scale: 'sum[0, 3]', color: 'color(sum)' });
    expect(kinds(kitOf({ color: { rule: 'multiply', type: 'ink' } })).color).toBe('ink(multiply)');
    expect(kinds(kitOf({ turn: { rule: 'angle' } })).turn).toBe('angle(360)');
    expect(kinds(kitOf({ color: { rule: 'overlay', type: 'color' } })).color).toBe(
      'color(overlay)',
    );
    expect(
      kinds(kitOf({ glow: { rule: 'norm' }, offset: { rule: 'min', bounds: [0, 9] } })),
    ).toMatchObject({
      glow: 'norm(2)',
      offset: 'vec(2, min[0, 9])',
    });
  });
});

describe('compile', () => {
  // @ts-expect-error A saved offset needs both coordinates.
  void ({ at: 0, delta: { offset: [12] } } satisfies Stop);

  it('a keys voice gives the poses the hand-written cue gives', () => {
    const stops: Stop[] = [
      { at: 0, delta: { scale: 1, offset: [0, 0] } },
      { at: 1, delta: { scale: 2, offset: [10, -5] } },
    ];
    const built = compile(
      comp([
        voice({
          id: 'a',
          patch: { kind: 'keys', period: 500, stops },
          loop: 2,
          stagger: { code: '(s) => s.col * 100' },
          fade: { in: 200 },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: keys<Subject, Mixed>(500, stops.map(mixedStop)),
      loop: 2,
      stagger: (s) => s.col * 100,
      fade: { in: 200 },
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
  });

  it('a fn voice with state and step gives the hand-written poses', () => {
    const at = '(phase, s, set) => ({ turn: set.state.n + phase * s.col })';
    const built = compile(
      comp([
        voice({
          id: 'f',
          patch: {
            kind: 'fn',
            period: 300,
            writes: ['turn'],
            at,
            state: '() => ({ n: 0 })',
            step: '(st) => { st.n++; }',
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      loop: true,
      patch: patch<(typeof subjects)[0], Mixed, { n: number }>(
        300,
        (phase, s, set) => ({ turn: set.state.n + phase * s.col }),
        {
          writes: ['turn'],
          state: () => ({ n: 0 }),
          step: (st) => {
            st.n++;
          },
        },
      ),
    });
    same(built, hand);
  });

  it("a fn voice's catchUp reaches its cue: fresh skips the steps from a mid-frame start to the frame", () => {
    const turns = (catchUp?: 'fresh') => {
      const built = compile(
        comp([
          voice({
            id: 'f',
            stepMs: 1,
            start: 10,
            ...(catchUp ? { catchUp } : {}),
            patch: {
              kind: 'fn',
              period: 300,
              writes: ['turn'],
              at: '(phase, s, set) => ({ turn: set.state.n })',
              state: '() => ({ n: 0 })',
              step: '(st) => { st.n++; }',
            },
          }),
        ]),
        subjects,
      );
      expect(built.errors).toEqual([]);
      return built;
    };
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      loop: true,
      start: 10,
      stepMs: 1,
      catchUp: 'fresh',
      patch: patch<(typeof subjects)[0], Mixed, { n: number }>(
        300,
        (_phase, _s, set) => ({ turn: set.state.n }),
        {
          writes: ['turn'],
          state: () => ({ n: 0 }),
          step: (st) => {
            st.n++;
          },
        },
      ),
    });
    same(turns('fresh'), hand);
    const exact = turns();
    const fresh = turns('fresh');
    const [late] = subjects as [(typeof subjects)[0]];
    for (let t = 0; t <= 10 * FRAME; t += FRAME) {
      exact.transport.sync(t);
      fresh.transport.sync(t);
      exact.mix.probe(late);
      fresh.mix.probe(late);
    }
    expect(fresh.mix.probe(late).turn).toBeLessThan(exact.mix.probe(late).turn as number);
  });

  it('a spring voice gives the hand-written poses', () => {
    const built = compile(
      comp([
        voice({
          id: 's',
          patch: {
            kind: 'spring',
            channel: 'offset',
            opts: { to: { code: '(s) => [s.col * 10, 0]' }, from: [0, 0], stiffness: 120 },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: spring<(typeof subjects)[0], Mixed, number[]>('offset', {
        to: (s) => [s.col * 10, 0],
        from: [0, 0],
        stiffness: 120,
      }),
    });
    same(built, hand);
  });

  it('a glide voice gives the hand-written poses', () => {
    const built = compile(
      comp([
        voice({
          id: 'g',
          patch: {
            kind: 'glide',
            channel: 'turn',
            opts: { from: 0, velocity: { code: '(s) => s.col * 40' }, ms: 400 },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: glide<(typeof subjects)[0], Mixed, number>('turn', {
        from: 0,
        velocity: (s) => s.col * 40,
        ms: 400,
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
  });

  it('a keys voice with per-channel eases and delays gives the hand-written poses', () => {
    const stops = [
      { at: 0, delta: { scale: 1, turn: 0 } },
      { at: 1, delta: { scale: 2, turn: 90 } },
    ];
    const built = compile(
      comp([
        voice({
          id: 'k',
          patch: {
            kind: 'keys',
            period: 1000,
            stops,
            ease: 'ease-in',
            easeBy: { turn: { steps: 4, jump: 'end' } },
            delayBy: { scale: 250 },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      loop: true,
      patch: keys<(typeof subjects)[0], Mixed>(1000, stops.map(mixedStop), {
        ease: 'ease-in',
        easeBy: (ch) => (ch === 'turn' ? { steps: 4, jump: 'end' } : undefined),
        delayBy: (ch) => (ch === 'scale' ? 250 : 0),
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
  });

  it('a wave voice gives the hand-written poses, swinging scale around its rest', () => {
    const swing = voice({
      id: 'w',
      patch: {
        kind: 'wave',
        period: 600,
        shape: 'triangle',
        cycles: 2,
        phase: 0.25,
        depth: { scale: 0.5, turn: 30 },
      },
    });
    const built = compile(comp([swing]), subjects);
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      loop: true,
      patch: wave<(typeof subjects)[0], Mixed>(600, {
        shape: 'triangle',
        cycles: 2,
        phase: 0.25,
        depth: { scale: 0.5, turn: 30 },
        kit: KIT,
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
    const fresh = compile(comp([swing]), subjects);
    fresh.transport.sync(0);
    expect(fresh.mix.probe(subjects[0] as (typeof subjects)[0]).scale).toBeCloseTo(1.5, 9);
  });

  it('folds by the rules a composition names', () => {
    const rules = { scale: { rule: 'max' as const }, turn: { rule: 'last' as const } };
    const stops = [{ at: 0, delta: { scale: 1.5, turn: 30 } }];
    const keyed = (id: string, start: number): Voice =>
      voice({ id, start, patch: { kind: 'keys', period: 1000, stops } });
    const built = compile({ ...comp([keyed('a', 0), keyed('b', 500)]), rules }, subjects);
    const hand = mix<(typeof subjects)[0], Mixed>(kitOf(rules), { stepMs: FRAME });
    for (const start of [0, 500])
      hand.cue({
        patch: keys<(typeof subjects)[0], Mixed>(1000, stops.map(mixedStop)),
        start,
        loop: true,
      });
    expect(built.errors).toEqual([]);
    same(built, hand);
  });

  it('a tween voice gives the hand-written poses', () => {
    const built = compile(
      comp([
        voice({
          id: 'w',
          patch: {
            kind: 'tween',
            channel: 'scale',
            opts: {
              from: 1,
              to: { code: '(s) => 1 + s.row' },
              ms: { code: '(s) => 300 + s.col * 100' },
            },
            ease: 'linear',
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: tween<(typeof subjects)[0], Mixed, number>('scale', {
        from: 1,
        to: (s) => 1 + s.row,
        ms: (s) => 300 + s.col * 100,
        ease: 'linear',
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
  });

  it('a motion option that throws for some subjects falls back to the channel rest', () => {
    const built = compile(
      comp([
        voice({
          id: 's',
          patch: {
            kind: 'spring',
            channel: 'offset',
            opts: {
              to: { code: '(s) => (s.col === 1 ? s.nope.x : [s.col * 10, 0])' },
              from: [5, 5],
            },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: spring<(typeof subjects)[0], Mixed, number[]>('offset', {
        to: (s) => (s.col === 1 ? [0, 0] : [s.col * 10, 0]),
        from: [5, 5],
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand, 3000);
    const thrown = subjects.find((s) => s.col === 1) as (typeof subjects)[0];
    expect(built.mix.probe(thrown).offset).toEqual([0, 0]);
    expect(built.faults.get('s')?.count).toBeGreaterThan(0);
  });

  it('a motion patch blits refuses to build is a field error, and compile returns', () => {
    const ok = voice({
      id: 'ok',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
    });
    const zero = voice({
      id: 'zero',
      patch: { kind: 'tween', channel: 'scale', opts: { from: 1, to: 2, ms: 0 } },
    });
    const aimless = voice({
      id: 'aimless',
      patch: { kind: 'spring', channel: 'offset', opts: { from: [0, 0] } },
    });
    const built = compile(comp([zero, aimless, ok]), subjects);
    expect(built.errors.map((e) => [e.voice, e.field])).toEqual([
      ['zero', 'opts.ms'],
      ['aimless', 'opts.to'],
    ]);
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as never).glow).toBe(1);
    expect([...built.handles.keys()]).toEqual(['ok']);
  });

  it('an expression on an option that takes a number is a field error, and every one is named', () => {
    const v = voice({
      id: 'g',
      patch: {
        kind: 'glide',
        channel: 'turn',
        opts: { from: { code: '(s) =>' }, ms: { code: '(s) => 300' }, settle: { code: '() => 0' } },
      },
    });
    const built = compile(comp([v]), subjects);
    expect(built.errors.map((e) => [e.field, e.error === 'takes a number'])).toEqual([
      ['opts.from', false],
      ['opts.ms', true],
      ['opts.settle', true],
    ]);
    expect(built.handles.size).toBe(0);
  });

  it('a tween whose ms throws for a subject snaps that subject to the fallback target', () => {
    const built = compile(
      comp([
        voice({
          id: 'w',
          patch: {
            kind: 'tween',
            channel: 'scale',
            opts: { from: 2, to: 3, ms: { code: '(s) => (s.col === 1 ? s.nope.x : 500)' } },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: tween<(typeof subjects)[0], Mixed, number>('scale', {
        from: 2,
        to: 3,
        ms: (s) => (s.col === 1 ? FRAME : 500),
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
    expect(built.mix.probe(subjects.find((s) => s.col === 1) as never).scale).toBe(3);
  });

  it('an option expression returning what blits refuses counts a fault and uses the fallback', () => {
    const built = compile(
      comp([
        voice({
          id: 'w',
          patch: {
            kind: 'tween',
            channel: 'scale',
            opts: { from: 2, to: 3, ms: { code: '(s) => s.col * 100' } },
          },
        }),
        voice({
          id: 's',
          patch: {
            kind: 'spring',
            channel: 'offset',
            opts: { to: { code: '(s) => (s.col === 2 ? [1, 2, 3] : [s.col, 0])' }, from: [5, 5] },
          },
        }),
      ]),
      subjects,
    );
    const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
    hand.cue({
      patch: tween<(typeof subjects)[0], Mixed, number>('scale', {
        from: 2,
        to: 3,
        ms: (s) => (s.col === 0 ? FRAME : s.col * 100),
      }),
    });
    hand.cue({
      patch: spring<(typeof subjects)[0], Mixed, number[]>('offset', {
        to: (s) => (s.col === 2 ? [0, 0] : [s.col, 0]),
        from: [5, 5],
      }),
    });
    expect(built.errors).toEqual([]);
    same(built, hand);
    expect(built.faults.get('w')?.count).toBeGreaterThan(0);
    expect(built.faults.get('w')?.first).toBe('opts.ms takes a positive number');
    expect(built.faults.get('s')?.first).toBe('opts.to takes 2 numbers');
  });

  it('a fixed option of the wrong shape is a field error', () => {
    const v = voice({
      id: 's',
      patch: { kind: 'spring', channel: 'offset', opts: { to: 5, from: [0, 0, 0] } },
    });
    expect(compile(comp([v]), subjects).errors.map((e) => [e.field, e.error])).toEqual([
      ['opts.to', 'takes 2 numbers'],
      ['opts.from', 'takes 2 numbers'],
    ]);
  });

  it('voices fold in the order the composition lists them', () => {
    const layer = (id: string, turn: number, color: number) =>
      voice({
        id,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { turn, color } }] },
      });
    const order = [layer('a', 0.1, 0xff0000), layer('b', 0.2, 0x00ff00), layer('c', 0.3, 0x0000ff)];
    for (const voices of [order, [...order].reverse()]) {
      const built = compile(comp(voices), subjects);
      const hand = mix<(typeof subjects)[0], Mixed>(KIT, { stepMs: FRAME });
      for (const v of voices)
        if (v.patch.kind === 'keys') hand.cue({ patch: keys(100, v.patch.stops.map(mixedStop)) });
      same(built, hand, 100);
    }
    const forward = compile(comp(order), subjects);
    const back = compile(comp([...order].reverse()), subjects);
    forward.transport.sync(0);
    back.transport.sync(0);
    const s0 = subjects[0] as never;
    expect(forward.mix.probe(s0).turn).not.toBe(back.mix.probe(s0).turn);
    expect(toHex(forward.mix.probe(s0).color as number[])).toBe(0x0000ff);
    expect(toHex(back.mix.probe(s0).color as number[])).toBe(0xff0000);
  });

  it('skips a voice with a bad expression, names the field, and keeps the rest', () => {
    const ok = voice({
      id: 'ok',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
    });
    const bad = voice({ id: 'bad', patch: ok.patch, stagger: { code: '(s) =>' } });
    const built = compile(comp([ok, bad]), subjects);
    expect(built.errors.map((e) => [e.voice, e.field])).toEqual([['bad', 'stagger']]);
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as never).glow).toBe(1);
    expect(built.handles.has('bad')).toBe(false);
    expect([...built.patches.keys()]).toEqual(['ok']);
  });

  it('a voice reusing an earlier voice’s name is a field error and is not cued', () => {
    const p: PatchSource = { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] };
    const built = compile(
      comp([voice({ id: 'a', name: 'x', patch: p }), voice({ id: 'b', name: 'x', patch: p })]),
      subjects,
      { solos: true },
    );
    expect(built.errors).toEqual([
      { voice: 'b', field: 'name', error: 'another voice is named "x"', line: null },
    ]);
    expect([...built.handles.keys()]).toEqual(['a']);
    expect([...built.solos.keys()]).toEqual(['a']);
  });

  it('an anchor to a voice that does not exist leaves the voice pending without throwing', () => {
    const v = voice({
      id: 'late',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
      anchor: { start: { after: 'gone' } },
    });
    const built = compile(comp([v]), subjects);
    built.transport.sync(0);
    built.transport.sync(500);
    expect(built.handles.get('late')?.state).toBe('pending');
  });

  it('an anchor on the out mark only keeps the voice start', () => {
    const glow = { kind: 'keys' as const, period: 100, stops: [{ at: 0, delta: { glow: 1 } }] };
    const a = voice({
      id: 'a',
      name: 'a',
      start: 500,
      patch: glow,
      anchor: { out: { with: 'b' } },
    });
    const b = voice({ id: 'b', name: 'b', start: 2000, patch: glow });
    const built = compile(comp([a, b]), subjects);
    built.transport.sync(100);
    expect(built.handles.get('a')?.state).toBe('pending');
    built.transport.sync(600);
    expect(built.handles.get('a')?.state).toBe('live');
  });

  it('a solo mix shows one voice as if the others were silent', () => {
    const a = voice({
      id: 'a',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 0.5 } }] },
    });
    const b = voice({
      id: 'b',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 0.9 } }] },
    });
    const built = compile(comp([a, b]), subjects, { solos: true });
    const solo = built.solos.get('a');
    built.transport.sync(0);
    expect(solo?.probe(subjects[0] as never).glow).toBe(0.5);
  });

  it('a level is shared by every mix', () => {
    const c = comp([
      voice({
        id: 'w',
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
        weight: { code: 'level("k")' },
      }),
    ]);
    c.levels = [{ name: 'k', value: 0.25, min: 0, max: 1 }];
    const built = compile(c, subjects, { solos: true });
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as never).glow).toBeCloseTo(0.25, 12);
    built.levels.get('k')?.set(1);
    built.transport.sync(FRAME);
    expect(built.mix.probe(subjects[0] as never).glow).toBe(1);
    expect(built.solos.get('w')?.probe(subjects[0] as never).glow).toBe(1);
  });
});

describe('compile, unlisted', () => {
  const c = comp([voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } })]);
  const listed = (m: unknown) =>
    watched()
      .entries()
      .some((e) => e.mix === m);

  it('keeps a compile that is only read off the debug panel, solos too', () => {
    const b = compile(c, subjects, { solos: true, listed: false });
    expect(listed(b.mix)).toBe(false);
    for (const m of b.solos.values()) expect(listed(m)).toBe(false);
    b.transport.sync(0);
    expect(b.mix.probe(subjects[0] as never)).toBeDefined();
  });

  it('lists one by default', () => {
    expect(listed(compile(c, subjects).mix)).toBe(true);
  });
});

describe('compile, solos on named scores', () => {
  const keysOf = { kind: 'keys' as const, period: 1000, stops: [] };
  const q = voice({
    id: 'q',
    patch: keysOf,
    start: 100,
    loop: false,
    score: 's',
    tags: ['x'],
    anchor: { end: { with: { tag: 'x', score: 's', resolver: 'first' } } },
  });
  const b = voice({ id: 'b', patch: keysOf, start: 500, loop: false, score: 's', tags: ['x'] });
  const c = { ...comp([q, b]), announced: [{ name: 'beat', at: 300, score: 's' }] };

  it('places the full mix the same with solos as without', () => {
    expect(placedOf(compile(c, subjects, { solos: true })).get('q')?.end).toBe(
      placedOf(compile(c, subjects)).get('q')?.end,
    );
  });

  it('hears a mark announced on a named score once in the full mix', () => {
    const built = compile(c, subjects, { solos: true });
    built.transport.sync(0);
    const beats = built.mix
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .filter((m) => m.name === 'beat' && m.score === 's');
    expect(beats).toHaveLength(1);
  });
});

it('names every mix of a compile given no name, solos too', () => {
  const b = compile(
    comp([voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } })]),
    subjects,
    {
      solos: true,
    },
  );
  const nameOf = (m: unknown) =>
    watched()
      .entries()
      .find((e) => e.mix === m)?.name;
  expect(nameOf(b.mix)).toBe('t');
  expect(nameOf(b.solos.get('a'))).toBe('t · solo a');
});

it('catches a throwing custom ease in a direct pointer weight', () => {
  const built = compile(
    {
      ...comp([
        voice({
          id: 'w',
          patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
          weight: { code: 'around(3, { ease: () => { throw Error("curve"); } })' },
        }),
      ]),
      stage: { kind: 'dots', cols: 2, rows: 1 },
    },
    subjects,
    { listed: false },
  );
  built.pointer.move(0, 0);
  built.transport.sync(0);
  expect(built.mix.probe(subjects[0] as never).glow).toBe(0);
  expect(built.faults.get('w')?.first).toBe('curve');
});

it('does not track a circle for an easing that fails to build', () => {
  const pointer = new Pointer(0, 0);
  const read = pointer.aroundIn(mix(KIT));
  for (let i = 0; i < 3; i++) expect(() => read(3, { ease: 'smooth' as never })).toThrow();
  expect(pointer.circles.size).toBe(0);
});

it('refuses an easing of two forms whether or not one of them was read before', () => {
  const read = new Pointer(0, 0).aroundIn(mix(KIT));
  const both = { steps: 2, linear: [0, 1] } as never;
  expect(() => read(3, { ease: both })).toThrow(/one form/);
  read(3, { ease: { linear: [0, 1] } });
  read(3, { ease: { steps: 2 } });
  expect(() => read(3, { ease: both })).toThrow(/one form/);
  expect(() => read(3, { ease: { linear: [0, 1], jump: 'end' } as never })).toThrow(/jump/);
});

it('reuses equal pointer easings, and keeps the circles read last without refusing one', () => {
  const pointer = new Pointer(0, 0);
  const m = mix<Subject, Mixed>(KIT);
  const dot = subjects[0] as Subject;
  m.plot([dot], new Float64Array([0, 0]));
  const read = pointer.aroundIn(m);
  const stepped = read(3, { ease: { steps: 3, jump: 'start' } });
  expect(read(3, { ease: { jump: 'start', steps: 3 } })).toBe(stepped);
  for (let i = 0; i < 300; i++) read(3, { ease: (u) => u * u });
  expect(pointer.circles.size).toBe(1);
  const near = read(4);
  for (let i = 5; i <= 500; i++) {
    read(i);
    expect(read(3, { ease: { steps: 3, jump: 'start' } })).toBe(stepped);
  }
  expect(pointer.circles.size).toBeLessThanOrEqual(128);
  expect(read(500)(dot, {} as never)).toBe(1);
  // Held since before its circle was let go of, it still follows the pointer.
  expect(read(4)).not.toBe(near);
  pointer.move(2, 0);
  expect(near(dot, {} as never)).toBe(0.5);
});

describe('a pointer weight', () => {
  const glowing = (code: string, lanes: boolean) => {
    const c = {
      ...comp([
        voice({
          id: 'glow',
          weight: { code },
          patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
        }),
      ]),
      mix: { lanes },
    };
    return new Player(() => compile(c, subjects, { listed: false }), subjects);
  };

  it('that is around itself is handed to the mix as made, so its circle bounds what it weighs', () => {
    const weight = { code: 'around(1, { ease: "ease-out" })' };
    const patch = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
    const v = voice({ id: 'v', patch, weight });
    const { scope } = compile(comp([v]), subjects, { listed: false });
    const made = specOf(v, scope, [], KIT);
    if ('errors' in made) throw new Error('did not compile');
    const direct = scope.around?.(1, { ease: 'ease-out' });
    expect(made.spec.weight).toBe(direct);
    expect(compileNumberSignal(weight, scope, 'weight')).toMatchObject({ fn: direct });
    expect(direct).not.toHaveProperty('input');
  });

  it.each([
    ['around(5)', true],
    ['around(5)', false],
    ['(s) => around(5)(s)', true],
    ['(s) => around(5)(s)', false],
  ])('%s reads the pointer where it is now, read or sought back (lanes %s)', (code, lanes) => {
    const p = glowing(code, lanes);
    p.point(0, 0);
    play(p, 500);
    expect(p.columns.glow[0]).toBe(1);
    // Paused, it follows a move at once.
    p.point(1, 0);
    expect(p.columns.glow[0]).toBeCloseTo(0.8);
    play(p, 800);
    expect(p.built.mix.project(300).probe(subjects[0] as Subject).glow).toBeCloseTo(0.8);
    p.built.transport.seek(300);
    const glow = new Float64Array(subjects.length);
    p.built.mix.pull(subjects, { glow });
    expect(glow[0]).toBeCloseTo(0.8);
    expect(p.built.handles.get('glow')?.weightOf(subjects[0] as Subject)).toBeCloseTo(0.8);
  });
});

it('plots subjects for a pointer weight written with an escaped identifier', () => {
  const patch = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
  const built = compile(
    comp([voice({ id: 'w', patch, weight: { code: String.raw`\u0061round(3)` } })]),
    subjects,
    { listed: false },
  );
  built.pointer.move(0, 0);
  built.transport.sync(0);
  expect(built.mix.probe(subjects[0] as never).glow).toBe(1);
});

const functionVoice = (
  id: string,
  writes: Extract<PatchSource, { kind: 'fn' }>['writes'],
  at: string,
  role?: string,
) =>
  voice({
    id,
    patch: { kind: 'fn', period: 1000, writes, at },
    ...(role === undefined ? {} : { role }),
  });

it('retains an explicitly empty role for authored voices', () => {
  const c = comp([
    functionVoice('a', ['scale'], '() => ({ scale: 2 })', ''),
    functionVoice('b', ['scale'], '() => ({ scale: 2 })', ''),
  ]);
  const built = compile(c, subjects);
  try {
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as (typeof subjects)[number]).scale).toBe(2);
  } finally {
    close(built);
  }
});

it('loads a function patch with no written channels', () => {
  const c = comp([functionVoice('silent', [], '() => ({})')]);
  const loaded = load(JSON.parse(JSON.stringify(c)));
  expect(loaded).toEqual(c);
  const built = compile(loaded ?? c, subjects);
  try {
    expect(built.errors).toEqual([]);
  } finally {
    close(built);
  }
});

it('folds duplicate imported writes only once', () => {
  const c = comp([functionVoice('spin', ['turn', 'turn'], '() => ({ turn: 30 })')]);
  const built = compile(load(JSON.parse(JSON.stringify(c))) ?? c, subjects);
  try {
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as (typeof subjects)[number]).turn).toBe(30);
  } finally {
    close(built);
  }
});

it('records a fault for a function patch that writes an authored color array', () => {
  const c = comp([functionVoice('color', ['color'], '() => ({ color: [0, 0, 0, 1] })')]);
  const built = compile(c, subjects);
  try {
    built.transport.sync(0);
    built.mix.probe(subjects[0] as (typeof subjects)[number]);
    expect(built.faults.get('color')?.first).toContain('takes an integer');
  } finally {
    close(built);
  }
});

it.each(['() => [40, 0]', '(p) => p === 0 ? [40, 0] : { offset: [40, 0] }'])(
  'faults an array returned by a function patch: %s',
  (at) => {
    const built = compile(comp([functionVoice('move', ['offset'], at)]), subjects);
    try {
      built.transport.sync(0);
      const subject = subjects[0] as (typeof subjects)[number];
      expect(built.mix.probe(subject).offset).toEqual([0, 0]);
      expect(built.faults.get('move')?.first).toBe('at takes an object');
      if (at.startsWith('(p)')) {
        const count = built.faults.get('move')?.count;
        built.transport.sync(100);
        expect(built.mix.probe(subject).offset).toEqual([40, 0]);
        expect(built.faults.get('move')?.count).toBe(count);
      }
    } finally {
      close(built);
    }
  },
);

it('continues reading declared channels after an output getter throws', () => {
  const c = comp([
    functionVoice(
      'getter',
      ['glow', 'scale'],
      '() => ({ get glow() { throw new Error("missing glow"); }, scale: 2 })',
    ),
  ]);
  const built = compile(c, subjects);
  try {
    built.transport.sync(0);
    const pose = built.mix.probe(subjects[0] as (typeof subjects)[number]);
    expect(pose.scale).toBe(2);
    expect(built.faults.get('getter')?.first).toBe('at glow: missing glow');
  } finally {
    close(built);
  }
});

it('keeps an invalid function output out of its role handoff', () => {
  const c = comp([
    functionVoice('good', ['scale'], '() => ({ scale: 3 })', 'role'),
    functionVoice('invalid', ['scale'], '() => ({ scale: "bad" })', 'role'),
  ]);
  const built = compile(c, subjects);
  try {
    built.transport.sync(0);
    expect(built.mix.probe(subjects[0] as (typeof subjects)[number]).scale).toBe(3);
    expect(built.faults.get('invalid')?.first).toBe('at scale takes a number');
  } finally {
    close(built);
  }
});

it('keeps a read-only compile out of registry notifications from construction to close', () => {
  const changes: string[] = [];
  const off = watched().on((change) => changes.push(change.kind));
  try {
    close(compile(comp([]), subjects, { listed: false }));
    expect(changes).toEqual([]);
  } finally {
    off();
  }
});

it('reserves authored scores before choosing private aliases for solo queries', () => {
  const c = {
    ...comp([
      voice({ id: 'a', score: 'intro', patch: { kind: 'keys', period: 100, stops: [] } }),
      voice({ id: 'b', score: 'intro · solo a', patch: { kind: 'keys', period: 100, stops: [] } }),
    ]),
    announced: [{ score: 'intro', at: 50, name: 'beat' }],
  };
  const built = compile(c, subjects, { solos: true, listed: false });
  try {
    expect(built.soloScores).not.toContain('intro · solo a');
    const copied = built.mix
      .marks(0, 100)
      .filter((m) => m.name === 'beat')
      .map((m) => m.score);
    expect(copied).toContain('intro');
    expect(copied).toContain('intro · solo a 2');
    expect(copied).not.toContain('intro · solo a');
  } finally {
    close(built);
  }
});

it('invalidates the same frame when an inline pointer radius moves with lanes enabled', () => {
  const c = comp([
    voice({
      id: 'glow',
      weight: { code: '(s, set) => around(1, { ease: u => u * u })(s, set) * 0.5' },
      patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
    }),
  ]);
  const built = compile({ ...c, mix: { lanes: true } }, subjects, { listed: false });
  const s = subjects[0];
  if (s === undefined) throw new Error('expected a subject');
  const glow = new Float64Array(subjects.length);
  const read = () => {
    built.mix.pull(subjects, { glow });
    return glow[0];
  };
  try {
    built.transport.sync(0);
    built.pointer.move(s.col, s.row);
    expect(read()).toBeCloseTo(0.5);
    built.pointer.move(s.col + 5, s.row);
    expect(read()).toBe(0);
    built.pointer.move(s.col, s.row);
    expect(read()).toBeCloseTo(0.5);
    for (let t = 1; t <= 300; t++) {
      built.transport.sync(t);
      expect(read()).toBeCloseTo(0.5);
    }
    built.transport.seek(100);
    expect(read()).toBeCloseTo(0.5);
    expect(built.pointer.circles.size).toBe(1);
    expect(built.faults.get('glow')?.count ?? 0).toBe(0);
  } finally {
    close(built);
  }
});

it('does not reuse the curve of a pointer shape before its steps changed', () => {
  const dot = subjects[0] as Subject;
  const m = mix<Subject, Mixed>(KIT);
  m.plot([dot], new Float64Array([0, 0]));
  const sample = new Pointer(0.6, 0).aroundIn(m);
  const shape = { steps: 2 };
  expect(sample(1, { ease: shape })(dot, undefined as never)).toBe(0);
  shape.steps = 4;
  expect(sample(1, { ease: shape })(dot, undefined as never)).toBe(0.25);
  expect(sample(1, { ease: { steps: 4 } })(dot, undefined as never)).toBe(0.25);
});

it('carries the bound of a direct custom curve and faults a composite as a whole', () => {
  const c = comp([]);
  c.voices = [
    voice({
      id: 'pointer',
      patch: { kind: 'keys', period: 100, stops: [] },
      weight: { code: 'around(1)' },
    }),
  ];
  const built = compile(c, subjects, { listed: false });
  try {
    const direct = compileNumberSignal(
      { code: 'around(1, { ease: u => u * u })' },
      built.scope,
      'weight',
    );
    if ('error' in direct) throw new Error(direct.error);
    expect(carried(direct.fn, built.mix)?.r).toBe(1);

    const composite = compileNumberSignal(
      { code: 's => 1 - around(10, { ease: () => { throw Error("curve"); } })(s)' },
      built.scope,
      'weight',
    );
    if ('error' in composite) throw new Error(composite.error);
    expect(composite.fn(subjects[0] as Subject, undefined as never)).toBe(0);
    expect(composite.faults.first).toBe('curve');
  } finally {
    close(built);
  }
});

it.each([
  's => 1 - around(10, { ease: async () => { throw Error("curve"); } })(s)',
  '(() => { const circle = around(10, { ease: async () => { throw Error("curve"); } }); return s => 1 - circle(s); })()',
  'around(10, { ease: () => Promise.reject(Error("curve")) })',
])('contains a rejected pointer curve in %s', async (code) => {
  const built = compile(
    comp([
      voice({
        id: 'pointer',
        patch: { kind: 'keys', period: 100, stops: [] },
        weight: { code: 'around(10)' },
      }),
    ]),
    subjects,
  );
  try {
    for (const [field, fallback] of [
      ['weight', 0],
      ['blend', -1],
    ] as const) {
      const result = compileNumberSignal({ code }, built.scope, field);
      if ('error' in result) throw new Error(result.error);
      expect(result.fn(subjects[0] as Subject, undefined as never)).toBe(fallback);
      expect(result.faults).toEqual({
        count: 1,
        first: 'around ease must answer with a finite number',
      });
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  } finally {
    close(built);
  }
});

it.each([true, false])(
  'keeps a pointer weight’s bound, refreshed levels and replay, lanes %s',
  (lanes) => {
    const c = comp([
      voice({
        id: 'glow',
        patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
        weight: { code: 'around(10, { ease: u => u * level("gain")() })' },
      }),
    ]);
    const built = compile(
      { ...c, mix: { ...c.mix, lanes }, levels: [{ name: 'gain', value: 0.5, min: 0, max: 1 }] },
      subjects,
    );
    try {
      const code = 'around(10, { ease: u => u * level("gain")() })';
      const weight = compileNumberSignal({ code }, built.scope, 'weight');
      if ('error' in weight) throw new Error(weight.error);
      expect(carried(weight.fn, built.mix)?.r).toBe(10);
      const dot = subjects[0] as Subject;
      const glow = new Float64Array(subjects.length);
      const read = () => {
        built.mix.pull(subjects, { glow });
        return glow[0];
      };
      built.pointer.move(dot.col, dot.row);
      built.transport.sync(100);
      expect(read()).toBeCloseTo(0.5);
      built.transport.sync(200);
      expect(read()).toBeCloseTo(0.5);
      built.levels.get('gain')?.set(0.75);
      expect(read()).toBeCloseTo(0.75);
      built.transport.sync(300);
      expect(read()).toBeCloseTo(0.75);
      expect(built.mix.project(100).probe(dot).glow).toBeCloseTo(0.5);
    } finally {
      close(built);
    }
  },
);
