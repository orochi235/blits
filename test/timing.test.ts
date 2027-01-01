import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  type Handle,
  type Mix,
  mix,
  type OwnerHandle,
  type Patch,
  sum,
  transport,
  tween,
  type VoiceSpec,
} from '../src/index.js';

interface Pose {
  x: number;
}
const on = (duration = 400): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});
const made = (opts = {}) => mix<number, Pose>({ x: sum() }, opts);
const alone = (spec: Partial<VoiceSpec<number, Pose>>, m = made()) =>
  m.timing(m.cue({ patch: on(), ...spec }));
const open = Number.POSITIVE_INFINITY;

describe('a voice alone', () => {
  it('plays its passes from its start', () => {
    expect(alone({ start: 100, loop: 2 })).toEqual({
      state: 'shows',
      skipped: false,
      rate: 1,
      pass: 400,
      plays: { from: 100, to: 900 },
      shows: { from: 100, to: 900 },
      elapsed: 0,
      freeze: undefined,
      ownersFreeze: undefined,
      subjects: [],
    });
  });

  it.each([
    ['a seek into its passes', { loop: 2, seek: 300 }, 400, [0, 500], 300],
    ['a rate below 0', { loop: 2, rate: -1 }, 400, [0, 800], 800],
    ['a seek and a rate below 0', { loop: 2, rate: -2, seek: 500 }, 200, [0, 250], 500],
    ['an endless loop', { loop: true }, 400, [0, open], 0],
    ['an endless loop run back', { loop: true, rate: -1 }, 400, [0, open], 0],
    ['a seek before its passes', { seek: -200 }, 400, [200, 600], 0],
    ['a seek past its end, run back', { rate: -1, seek: 600 }, 400, [200, 600], 400],
    ['a clock held in its passes', { rate: 0, seek: 200 }, open, [0, open], 200],
    ['no passes', { patch: on(0) }, undefined, [0, open], 0],
    ['no passes, run back', { patch: on(0), rate: -1, seek: -50 }, undefined, [0, open], -50],
    ['no passes and a seek below 0', { patch: on(0), seek: -300 }, undefined, [300, open], 0],
  ] as const)('given %s', (_, spec, pass, [from, to], elapsed) => {
    expect(alone(spec as Partial<VoiceSpec<number, Pose>>)).toMatchObject({
      state: 'shows',
      pass,
      shows: { from, to },
      elapsed,
    });
  });

  it.each([
    ['a seek past its end', { seek: 500 }],
    ['a clock held before its passes', { rate: 0, seek: -200 }],
    ['a clock held at its end', { rate: 0, seek: 400 }],
    ['a target that takes nobody', { subjects: [] }],
  ])('never shows given %s', (_, spec) => {
    const t = alone(spec);
    expect(t.state).toBe('never');
    expect(t.shows).toBeUndefined();
    expect(t.plays).toBeDefined();
  });

  it('ends where an anchor or a fade cuts it, its passes as they were', () => {
    expect(alone({ anchor: { end: 150 } })).toMatchObject({
      plays: { from: 0, to: 400 },
      shows: { from: 0, to: 150 },
    });
    const m = made();
    const h = m.cue({ patch: on() });
    m.sync(100);
    h.fade({ over: 50 });
    expect(m.timing(h).shows).toEqual({ from: 0, to: 150 });
    expect(m.timing(h).plays).toEqual({ from: 0, to: 400 });
  });

  it('waits for an anchor with no time yet, and says its pass and rate', () => {
    const t = alone({ rate: 2, anchor: { start: { with: 'later' } } });
    expect(t).toMatchObject({ state: 'waiting', pass: 200, rate: 2, subjects: [] });
    expect(t.plays).toBeUndefined();
    expect(t.elapsed).toBeNaN();
  });

  it('reads in host time, through the mix rate and a rebase', () => {
    const m = made();
    m.sync(0);
    m.rate = 2;
    const h = m.cue({ patch: on(), start: 200 });
    expect(m.timing(h)).toMatchObject({ rate: 2, pass: 200, shows: { from: 200, to: 400 } });
    const n = made();
    n.sync(0);
    const k = n.cue({ patch: on(), start: 200 });
    n.rebase();
    n.sync(1000);
    const [start] = n.marks(0, 1e6);
    expect(n.timing(k).shows?.from).toBe(start?.timestamp);
  });

  it('follows a rate write and a seek made as it plays', () => {
    const m = made();
    const h = m.cue({ patch: on(1000) });
    m.sync(0);
    m.sync(500);
    h.rate = 2;
    expect(m.timing(h)).toMatchObject({ rate: 2, pass: 500, shows: { from: 0, to: 750 } });
    h.seek(800);
    expect(m.timing(h).shows).toEqual({ from: 0, to: 600 });
  });

  it('gives no pass length to a clock on a ramp, and where the ramp ends its passes', () => {
    const m = made();
    const h = m.cue({ patch: on(1000) });
    m.sync(0);
    h.ramp(3, 200);
    const t = m.timing(h);
    expect(t.pass).toBeUndefined();
    expect(t.shows).toEqual({ from: 0, to: 400 });
  });

  it('still answers once the voice has left', () => {
    const m = made();
    const h = m.cue({ patch: on() });
    m.sync(0);
    m.sync(1000);
    expect(h.state).toBe('done');
    expect(m.timing(h).shows).toEqual({ from: 0, to: 400 });
  });
});

describe('subjects', () => {
  const delays = [0, 100, 300];
  const stagger = (s: number) => delays[s] as number;

  it('are the named ones by default, each with its delay and its own passes', () => {
    const t = alone({ subjects: [0, 2], stagger, rate: 2 });
    expect(t.subjects).toEqual([
      { subject: 0, delay: 0, from: 0, to: 200 },
      { subject: 2, delay: 300, from: 150, to: 350 },
    ]);
    expect(t.shows).toEqual({ from: 0, to: 350 });
  });

  it('are those asked for that the voice reaches', () => {
    const m = made();
    const h = m.cue({ patch: on(), stagger, target: (s) => s !== 0 });
    expect(m.timing(h).subjects).toEqual([]);
    const t = m.timing(h, { subjects: [0, 1, 2] });
    expect(t.subjects.map((s) => s.subject)).toEqual([1, 2]);
    expect(t).toMatchObject({ plays: { from: 100, to: 700 }, elapsed: 100 });
    expect(m.timing(h, { subjects: [0] })).toMatchObject({
      state: 'never',
      subjects: [],
      plays: { from: 0, to: 0 },
    });
  });

  it.each([false, true])('are asked their stagger once, and play by it (history %s)', (history) => {
    const m = made(history ? { history: { ms: 1000, tape: createHistory } } : {});
    let asked = 0;
    const h = m.cue({ patch: on(), stagger: () => 100 * ++asked });
    const t = m.timing(h, { subjects: [0, 1, 2] });
    expect(m.timing(h, { subjects: [0, 1, 2] })).toEqual(t);
    expect(asked).toBe(3);
    m.sync(0);
    for (const s of [2, 1, 0]) m.probe(s);
    expect(asked).toBe(3);
    m.sync(150);
    expect([0, 1, 2].map((s) => m.probe(s).x)).toEqual([1, 0, 0]);
  });

  it('cannot change the mix as they are asked', () => {
    const m = made();
    const h = m.cue({
      patch: on(),
      stagger: () => {
        m.cue({ patch: on() });
        return 0;
      },
    });
    expect(() => m.timing(h, { subjects: [0] })).toThrow(/inside a patch/);
    expect(() => m.cue({ patch: on() })).not.toThrow();
  });
});

describe('loop', () => {
  it.each([1, 2, 5, true] as const)('answers as a voice cued with loop %s would', (loop) => {
    for (const spec of [
      {},
      { seek: 300 },
      { rate: -1 },
      { rate: -2, seek: 500 },
      { rate: 0, seek: 500 },
      { subjects: [0, 1], stagger: (s: number) => 150 * s - 50, rate: -0.5 },
    ])
      for (const was of [1, 3, true] as const) {
        const m = made();
        const under = { rate: -1, seek: 1500 };
        for (const owner of [undefined, m.owns({ rate: 2 }), m.owns(under)]) {
          const own = owner ? { owner } : {};
          const h = m.cue({ patch: on(), ...spec, ...own, loop: was });
          const want = m.timing(m.cue({ patch: on(), ...spec, ...own, loop }));
          expect(m.timing(h, { loop }), JSON.stringify({ spec, was })).toEqual(want);
        }
      }
  });

  it('answers as a voice cued with the loop would, for one whose rate a write turned before it started', () => {
    for (const spec of [{}, { rate: -1 }])
      for (const [rate, seek] of [
        [-1, undefined],
        [-2, undefined],
        [-1, 50],
        [1, undefined],
      ] as const)
        for (const was of [1, 3] as const) {
          const m = made();
          m.sync(0);
          const write = (h: Handle<number>): void => {
            if (seek !== undefined) h.seek(seek);
            h.rate = rate;
          };
          const h = m.cue({ patch: on(100), start: 200, ...spec, loop: was });
          const like = m.cue({ patch: on(100), start: 200, ...spec, loop: 2 });
          write(h);
          write(like);
          expect(m.timing(h, { loop: 2 }), JSON.stringify({ spec, rate, seek, was })).toEqual(
            m.timing(like),
          );
        }
  });

  it.each([
    ['a weight', (h: Handle<number>) => (h.weight = 0.5)],
    ['a rate', (h: Handle<number>) => (h.rate = -2)],
    ['a turn', (h: Handle<number>) => (h.rate = 1)],
    ['a seek', (h: Handle<number>) => h.seek(300)],
    [
      'a seek and a rate',
      (h: Handle<number>) => {
        h.seek(300);
        h.rate = -0.5;
      },
    ],
  ])('answers as a voice cued with the loop would, given %s written as it played', (_, write) => {
    for (const rate of [-1, 1])
      for (const owned of [false, true]) {
        const m = made();
        const owner = owned ? { owner: m.owns({}) } : {};
        const h = m.cue({ patch: on(), rate, ...owner });
        const like = m.cue({ patch: on(), rate, ...owner, loop: 2 });
        for (const t of [0, 100]) m.sync(t);
        write(h);
        write(like);
        expect(m.timing(h, { loop: 2 }), JSON.stringify({ rate, owned })).toEqual(m.timing(like));
      }
  });

  it('answers as a voice cued with the loop would, for one a ramp turned before its owner opened', () => {
    for (const rate of [1, -1]) {
      const m = made();
      const owner = m.owns({ start: 1000, seek: 400 });
      const cue = (loop: number) => m.cue({ owner, patch: on(100), start: 100, rate, loop });
      const [h, like] = [cue(1), cue(3)];
      for (const v of [h, like]) v.ramp(-rate, 800);
      const t = m.timing(h, { loop: 3 });
      expect(t).toEqual(m.timing(like));
      expect(t.state).toBe('shows');
      expect(m.timing(h).state).toBe('never');
    }
  });

  it('leaves a fade the host set, on the voice or its owner, to end it, its passes over or not', () => {
    for (const on_ of ['voice', 'owner'])
      for (const jumps of [false, true]) {
        const m = made();
        const owner = m.owns({});
        const h = m.cue({ owner, patch: on(100) });
        m.sync(0);
        (on_ === 'voice' ? h : owner).fade({ at: 80, over: 100 });
        for (const t of jumps ? [120, 180] : [80, 100, 170, 180, 250]) {
          m.sync(t);
          expect(m.timing(h, { loop: 2 }).shows, JSON.stringify({ on_, t })).toEqual({
            from: 0,
            to: 180,
          });
        }
      }
  });

  it('answers for one whose passes were over as it started, or have run out since', () => {
    for (const spec of [{ seek: 500 }, { seek: 500, fade: { out: 50 } }, {}])
      for (const owned of [false, true])
        for (const at of [0, 450]) {
          const asked = (loop: number, as: number) => {
            const m = made();
            const owner = owned ? { owner: m.owns({}) } : {};
            const h = m.cue({ patch: on(), start: 0, ...spec, ...owner, loop });
            m.sync(0);
            m.sync(at);
            return m.timing(h, { loop: as });
          };
          expect(asked(1, 3), JSON.stringify({ spec, owned, at })).toEqual(asked(3, 3));
        }
  });

  it('refuses what a cue would', () => {
    const m = made();
    const h = m.cue({ patch: on() });
    for (const loop of [0, 1.5, Number.NaN, -1])
      expect(() => m.timing(h, { loop })).toThrow(/loop/);
  });
});

describe('writes made as it plays', () => {
  it.each([
    ['seek', (h: Handle<number>) => h.seek(300)],
    ['rate', (h: Handle<number>) => (h.rate = 2)],
  ])('to a child by its %s are undone by an owner running back past them', (_, write) => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({ owner, patch: on() });
    m.sync(0);
    m.sync(100);
    write(h);
    m.sync(120);
    owner.rate = -1;
    // Back at 0 on the clock it ran before the write.
    const all = { from: 0, to: 240 };
    expect(m.timing(h)).toMatchObject({ plays: all, shows: all });
  });

  it.each([
    // At 100 at 500, it runs back to 0 from there; before, its clock read past its end.
    ['seek', (h: Handle<number>): void => void h.seek(100), { from: 500, to: 600 }, true],
    // Turned around past its end, it only runs on from it, and never played before.
    ['rate', (h: Handle<number>): void => h.ramp(-1, 0), null, false],
  ] as const)('to a child by its %s hold where its owner runs back', (_, write, plays, shows) => {
    const m = made();
    const h = m.cue({ owner: m.owns({ rate: -1, seek: 2000 }), patch: on() });
    m.sync(0);
    m.sync(500);
    write(h);
    const t = m.timing(h);
    if (plays === null) expect(t.plays?.to).toBe(t.plays?.from);
    else expect(t).toMatchObject({ plays });
    if (shows) expect(t.shows).toMatchObject(plays ?? {});
    else expect(t.shows).toBeUndefined();
  });

  it('do not bring back a voice whose passes ran out before its clock turned', () => {
    for (const owned of [false, true]) {
      const m = made();
      const h = m.cue({ patch: on(), ...(owned ? { owner: m.owns({}) } : {}) });
      m.sync(0);
      m.sync(350);
      h.ramp(-1, 225);
      expect(m.timing(h).shows?.to).toBeCloseTo(425, 6);
    }
  });

  it('let a child its paused clock held leave as its owner takes it back to its start', () => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({ owner, patch: on(), rate: 0 });
    m.sync(0);
    m.sync(300);
    h.rate = 1;
    m.sync(500);
    owner.rate = -1;
    expect(m.timing(h).shows).toEqual({ from: 0, to: 700 });
  });

  it('start a child where its owner turns past 0 and comes to it', () => {
    const m = made();
    const owner = m.owns({ rate: -0.5, seek: 100 });
    const h = m.cue({ owner, patch: on(), start: 125 });
    m.sync(0);
    m.sync(175);
    owner.ramp(0.5, 175);
    expect(m.timing(h).shows).toEqual({ from: 575, to: 1375 });
    m.sync(574);
    expect(h.state).toBe('pending');
    m.sync(575);
    expect(h.state).toBe('live');
  });

  it('leave a gap while an owner sits before its own start', () => {
    const m = made();
    const outer = m.owns({});
    const inner = m.owns({ owner: outer, start: 300 });
    const h = m.cue({ owner: inner, patch: on(), start: 100 });
    m.sync(0);
    m.sync(500);
    outer.seek(0);
    expect(m.timing(h).shows).toEqual({ from: 400, to: 1300 });
    m.sync(600);
    expect(m.probe(0).x).toBe(0);
    m.sync(950);
    expect(m.probe(0).x).toBe(1);
  });

  it('to a child hold from the mix time they were made, not where its owner first read that time', () => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({ owner, patch: on(1000), seek: -500 });
    m.cue({ owner, patch: { ...on(5000), at: () => ({ x: 0 }) } });
    for (const t of [0, 499, 500, 599]) m.sync(t);
    owner.seek(200);
    m.sync(700);
    m.sync(800);
    // On its owner's second lap past 400: the first ran it on the clock it had, into its passes at 500.
    h.seek(0);
    m.sync(801);
    expect(m.timing(h).shows).toEqual({ from: 500, to: 1800 });
  });

  it('to a child leave the clock it replaced in force over what came before them', () => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({ owner, patch: on(1000) });
    m.cue({ owner, patch: { ...on(5000), at: () => ({ x: 0 }) } });
    m.sync(0);
    m.sync(400);
    owner.rate = -1;
    m.sync(500);
    h.rate = 3;
    m.sync(501);
    expect(m.timing(h).shows).toEqual({ from: 0, to: 600 });
  });

  it('date a child through an owner’s plateau by the way each stretch runs, not the way it runs now', () => {
    const curve = (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2);
    const m = made();
    const owner = m.owns({ remap: { window: [0, 400], length: 400, curve } });
    const h = m.cue({ owner, patch: on(50), start: 100 });
    m.sync(0);
    m.sync(260);
    owner.ramp(-1, 200);
    const ahead = m.timing(h);
    m.sync(380);
    expect(m.timing(h)).toMatchObject({ plays: ahead.plays, shows: ahead.shows });
    expect(ahead.shows?.from).toBe(100);
  });

  describe('under an owner running back over a plateau its remap holds, last until it leaves it', () => {
    const curve = (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2);
    const remap = { window: [0, 400] as [number, number], length: 400, curve };
    /** What `cue` shows from mix time 330 on, its topmost owner running back from there: as said then, and as played. */
    const back = (
      deep: boolean,
      cue: (m: Mix<number, Pose>, owner: OwnerHandle<number>) => Handle<number>,
    ) => {
      const m = made();
      const outer = m.owns({ remap });
      const h = cue(m, deep ? m.owns({ owner: outer }) : outer);
      for (const t of [200, 330]) m.sync(t);
      outer.rate = -1;
      const said = m.timing(h);
      let last = 0;
      for (let t = 331; t < 1000; t++) {
        m.sync(t);
        if (m.probe(0).x !== 0) last = t;
      }
      expect(Math.abs((said.shows?.to as number) - last)).toBeLessThanOrEqual(1);
      expect(m.timing(h).shows).toEqual(said.shows);
    };

    it.each([false, true])('a nested owner that starts on it (two owners up: %s)', (deep) => {
      back(deep, (m, owner) =>
        m.cue({ owner: m.owns({ owner, start: 100 }), patch: on(1000), seek: 300 }),
      );
    });

    it.each([
      ['a rate', (h: Handle<number>) => (h.rate = 4)],
      ['a seek that keeps its state', (h: Handle<number>) => h.seek(60, { state: 'keep' })],
      ['a seek past its end', (h: Handle<number>) => h.seek(1200, { state: 'keep' })],
    ])('%s written on it', (_, write) => {
      for (const deep of [false, true])
        back(deep, (m, owner) => {
          const h = m.cue({ owner, patch: on(1000), seek: 30, freeze: 'after' });
          m.sync(0);
          m.sync(200);
          write(h);
          return h;
        });
    });
  });

  it('give a child that left the rate it left at, not one its owner took up after', () => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({ owner, patch: on(100) });
    m.cue({ owner, patch: on(1000) });
    m.sync(0);
    m.sync(200);
    owner.rate = 2;
    m.sync(250);
    owner.ramp(3, 200);
    expect(m.timing(h)).toMatchObject({ rate: 1, pass: 100 });
  });

  it.each([
    ['a rate', (m: Mix<number, Pose>) => (m.rate = 2)],
    ['a ramp', (m: Mix<number, Pose>) => m.ramp(3, 200)],
  ])('give a voice that left the rate the mix ran at then, whatever %s sets after', (_, set) => {
    for (const history of [false, true])
      for (const owned of [false, true])
        for (const synced of [false, true]) {
          const m = made(history ? { history: { ms: 10_000, tape: createHistory } } : {});
          m.sync(0);
          m.rate = 0.5;
          const owner = owned ? { owner: m.owns({ rate: 2 }) } : {};
          const h = m.cue({ ...owner, patch: on(100) });
          m.sync(owned ? 100 : 200);
          expect(h.state).toBe('done');
          const was = m.timing(h);
          expect(was).toMatchObject(owned ? { rate: 1, pass: 100 } : { rate: 0.5, pass: 200 });
          set(m);
          if (synced) m.sync(300);
          expect(m.timing(h)).toMatchObject({ rate: was.rate, pass: was.pass });
        }
  });

  it('leave it by the fade its passes had run into, though a seek puts its clock back in them', () => {
    const m = made();
    const h = m.cue({ patch: on(), seek: 400, fade: { out: 60 } });
    const like = m.cue({ patch: on(), seek: 400, loop: 2 });
    m.sync(0);
    for (const v of [h, like]) v.seek(100);
    expect(m.timing(h).shows).toEqual({ from: 0, to: 60 });
    expect(m.timing(h, { loop: 2 }).shows).toEqual(m.timing(like).shows);
    m.sync(59);
    expect(h.state).toBe('fading');
    m.sync(60);
    expect(h.state).toBe('done');
  });

  it('keep what it showed before a seek past its end', () => {
    const m = made();
    const h = m.cue({ patch: on(), start: 100 });
    m.sync(0);
    m.sync(300);
    h.seek(500);
    m.sync(310);
    expect(h.state).toBe('done');
    expect(m.timing(h).shows).toEqual({ from: 100, to: 300 });
  });
});

it('a fade begun in the passes counts to its end, past the last pass', () => {
  for (const write of [false, true]) {
    const m = made();
    const h = write
      ? m.cue({ patch: on() })
      : m.cue({ patch: on(), fade: { out: 200 }, anchor: { out: 350 } });
    m.sync(0);
    if (write) h.fade({ at: 350, over: 200 });
    expect(m.timing(h)).toMatchObject({ plays: { from: 0, to: 400 }, shows: { from: 0, to: 550 } });
    m.sync(549);
    expect(m.probe(0).x).toBeGreaterThan(0);
    m.sync(551);
    expect(m.probe(0).x).toBe(0);
  }
});

it('a fade begun over a frozen frame, its last pass over, adds nothing to when the passes show', () => {
  for (const [out, to] of [
    [500, 400],
    [350, 550],
  ]) {
    const m = made();
    const h = m.cue({ patch: on(), freeze: 'after', fade: { out: 200 }, anchor: { out } });
    for (const t of [0, 300, 450, 520]) {
      m.sync(t);
      expect(m.timing(h).shows).toEqual({ from: 0, to });
    }
    expect(m.timing(h, { loop: 2 }).shows).toEqual({ from: 0, to: 550 + (out === 500 ? 150 : 0) });
  }
  // Brought back into its passes, it fades from them.
  const m = made();
  const h = m.cue({
    patch: on(),
    seek: 500,
    freeze: 'after',
    fade: { out: 200 },
    anchor: { out: 850 },
  });
  h.ramp(-1, 400);
  expect(m.timing(h).shows).toEqual({ from: 500, to: 1050 });
});

it('a subject shows until its own fade out of the voice is over, during it and after', () => {
  for (const subjects of [[0], [0, 1], undefined]) {
    const m = made();
    const h = m.cue({ patch: on(), ...(subjects ? { subjects } : {}), stagger: (s) => 100 * s });
    const asked = (s: number[]) => m.timing(h, { subjects: s });
    for (const t of [0, 100]) m.sync(t);
    h.fade({ subject: 0, over: 50 });
    for (const t of [100, 149, 150, 200]) {
      m.sync(t);
      expect(asked([0]).shows).toEqual({ from: 0, to: 150 });
      expect(asked([0]).plays).toEqual({ from: 0, to: 400 });
      if (subjects?.length !== 1) expect(asked([0, 1]).shows).toEqual({ from: 0, to: 500 });
    }
  }
  const m = made();
  const h = m.cue({ patch: on(), start: 200, subjects: [0] });
  m.sync(0);
  h.fade({ subject: 0, over: 50 });
  expect(m.timing(h).state).toBe('never');
  // The voice's own fade carries only the subjects still in it past their passes.
  const k = m.cue({ patch: on(), start: 0, subjects: [0, 1] });
  k.fade({ subject: 0, over: 50 });
  k.fade({ at: 350, over: 200 });
  expect(m.timing(k, { subjects: [0] }).shows).toEqual({ from: 0, to: 50 });
  expect(m.timing(k).shows).toEqual({ from: 0, to: 550 });
});

it('a fade under an owner running back counts to its end, past the voice’s start', () => {
  const m = made();
  const owner = m.owns({ rate: -0.5, seek: 1075, start: 225 });
  const h = m.cue({
    owner,
    patch: on(),
    rate: -1,
    start: 650,
    fade: { out: 250 },
    anchor: { out: 550 },
    subjects: [0],
    stagger: () => 300,
  });
  expect(m.timing(h).shows?.to).toBe(1525);
  for (const t of [0, 900, 1270]) m.sync(t);
  expect(m.probe(0).x).toBe(1);
  m.sync(1500);
  expect(m.probe(0).x).toBeCloseTo(0.1, 6);
  m.sync(1530);
  expect(m.probe(0).x).toBe(0);
});

describe('an anchored end under an owner a ramp is turning back', () => {
  it.each([
    [{ out: 1000 }, 290],
    [{ out: 150 }, 120],
    [{ end: 1000 }, 290],
    [{ end: 150 }, 120],
  ])('%j ends where it will once turned', (anchor, at) => {
    const m = made();
    const owner = m.owns({});
    const h = m.cue({
      owner,
      start: 25,
      patch: on(),
      loop: true,
      seek: 5000,
      fade: { out: 100 },
      anchor,
    });
    m.sync(0);
    // Turned before its clock gets to the anchor's time, so it meets that only running back, if at all.
    m.sync(at);
    owner.ramp(-1, 200);
    const said = m.timing(h).shows?.to as number;
    let last = 0;
    for (let t = at; t < 2000; t += 1) {
      m.sync(t);
      if (m.probe(0).x !== 0) last = t;
    }
    expect(Math.abs(said - last)).toBeLessThanOrEqual(1);
  });
});

it('an end anchored to a sibling under an owner a ramp is turning back ends where it will', () => {
  const m = made();
  const owner = m.owns({});
  m.cue({ owner, patch: on(), start: 600, name: 'later' });
  const h = m.cue({ owner, start: 25, patch: on(0), anchor: { out: { with: 'later' } } });
  m.sync(0);
  m.sync(290);
  owner.ramp(-1, 200);
  const said = m.timing(h).shows?.to as number;
  let last = 0;
  for (let t = 290; t < 2000; t += 1) {
    m.sync(t);
    if (m.probe(1).x !== 0) last = t;
  }
  expect(Math.abs(said - last)).toBeLessThanOrEqual(1);
});

describe('a placement a host call has moved is answered as the next sync will make it', () => {
  type M = Mix<number, Pose>;
  type Spec = Partial<VoiceSpec<number, Pose>>;
  const mark = { of: 'a', mark: 'm' } as const;
  const target = (m: M, spec: Spec = {}) =>
    m.cue({ patch: on(1000), name: 'a', marks: { m: 600 }, ...spec });
  const at = (h: { rate: number }, rate: number) => () => {
    h.rate = rate;
  };
  const faster = (h: Handle<number>) => at(h, 2);
  /** By name: cues some voices, and gives those to ask of and the call that moves them. */
  const cases: Record<string, (m: M) => { ask: Handle<number>[]; call: () => void }> = {
    'an end, an out and a start': (m) => {
      const a = target(m);
      const ask = [
        { anchor: { end: mark } },
        { anchor: { out: mark }, fade: { out: 50 } },
        { anchor: { start: mark } },
        { anchor: { in: mark }, fade: { in: 40 } },
        { anchor: { start: mark, end: { of: 'a', mark: 'end' } } },
      ].map((spec) => m.cue({ patch: on(5000), ...(spec as Spec) }));
      return { ask, call: faster(a) };
    },
    'a chain': (m) => {
      const a = target(m);
      // Cued before what it waits on, so one round places it by where that was.
      const c = m.cue({ patch: on(), anchor: { start: { after: 'b' } } });
      const b = m.cue({ patch: on(200), name: 'b', anchor: { start: mark } });
      const d = m.cue({ patch: on(5000), anchor: { end: { with: 'b' } } });
      return { ask: [b, c, d], call: faster(a) };
    },
    'a start with no time any more': (m) => {
      const a = target(m);
      return {
        ask: [m.cue({ patch: on(), anchor: { start: mark } })],
        call: at(a, 0),
      };
    },
    'voices with an owner': (m) => {
      const owner = m.owns({ rate: 0.5 });
      const a = target(m, { owner });
      const ask = [{ start: mark }, { end: mark }].map((anchor) =>
        m.cue({ patch: on(5000), owner, anchor }),
      );
      return { ask, call: faster(a) };
    },
    'an owner that moves': (m) => {
      const a = target(m);
      const owner = m.owns({ anchor: { start: mark } });
      return {
        ask: [owner, m.cue({ patch: on(), owner, start: 50 })],
        call: faster(a),
      };
    },
    'an owner retimed': (m) => {
      const owner = m.owns({});
      target(m, { owner });
      return {
        ask: [m.cue({ patch: on(5000), owner, anchor: { end: mark } })],
        call: at(owner, 3),
      };
    },
    'a start pinned to host time': (m) => ({
      ask: [
        m.cue({ patch: on(), start: 500 }),
        m.cue({ patch: on(), start: 550, name: 'p' }),
        m.cue({ patch: on(), anchor: { start: { after: 'p' } } }),
      ],
      call: at(m, 2),
    }),
    'a span child whose floor moves': (m) => {
      const a = target(m, { score: 's' });
      const owner = m.span({ duration: 1500 });
      const earliest = { of: { score: 's', name: 'a' }, mark: 'm' };
      return {
        ask: [m.cue({ owner, patch: on(200), earliest }), m.cue({ owner, patch: on(100) })],
        call: faster(a),
      };
    },
    'a target that leaves': (m) => {
      const a = target(m);
      return {
        ask: [m.cue({ patch: on(), anchor: { start: { after: 'a' } } })],
        call: () => a.fade({ over: 0 }),
      };
    },
  };

  it.each(Object.keys(cases))('%s', (name) => {
    for (const history of [false, true]) {
      const m = made(history ? { history: { ms: 10_000, tape: createHistory } } : {});
      const { ask, call } = (cases[name] as (m: M) => ReturnType<(typeof cases)[string]>)(m);
      for (const t of [0, 100]) m.sync(t);
      const before = ask.map((h) => m.timing(h));
      call();
      const marks = m.marks(0, 1e5);
      const said = ask.map((h) => m.timing(h));
      expect(said).not.toEqual(before);
      // Asking placed nothing in the live mix.
      expect(m.marks(0, 1e5)).toEqual(marks);
      m.sync(100);
      expect(ask.map((h) => m.timing(h))).toEqual(said);
    }
  });

  it('through a voice in another mix on the transport', () => {
    const clock = transport();
    const [m, n] = [made({ transport: clock }), made({ transport: clock })];
    const a = target(m, { score: 's' });
    const h = n.cue({
      patch: on(),
      anchor: { start: { of: { score: 's', name: 'a' }, mark: 'm' } },
    });
    for (const t of [0, 100]) clock.sync(t);
    a.rate = 2;
    const said = n.timing(h);
    expect(said.shows).toEqual({ from: 350, to: 750 });
    clock.sync(100);
    expect(n.timing(h)).toEqual(said);
  });

  it('after each call, though nothing has synced since the last answer', () => {
    const m = made();
    const a = target(m);
    const h = m.cue({ patch: on(), anchor: { start: mark } });
    const k = m.cue({ patch: on(), anchor: { start: { with: 'cut' } } });
    for (const t of [0, 100]) m.sync(t);
    const from = () => [h, k].map((v) => m.timing(v).shows?.from);
    expect(from()).toEqual([600, undefined]);
    a.rate = 2;
    expect(from()).toEqual([350, undefined]);
    a.seek(400);
    expect(from()).toEqual([200, undefined]);
    m.announce('cut', { at: 150 });
    expect(from()).toEqual([200, 150]);
    m.sync(100);
    expect(from()).toEqual([200, 150]);
  });

  it('with each stagger asked once, where history keeps the answers', () => {
    const m = made({ history: { ms: 1000, tape: createHistory } });
    const a = target(m);
    let asked = 0;
    const h = m.cue({ patch: on(), anchor: { start: mark }, stagger: () => 10 * ++asked });
    for (const t of [0, 100]) m.sync(t);
    a.rate = 2;
    const said = m.timing(h, { subjects: [0, 1] });
    expect(m.timing(h, { subjects: [0, 1] })).toEqual(said);
    for (const t of [110, 400]) m.sync(t);
    for (const s of [1, 0]) m.probe(s);
    expect(asked).toBe(2);
    expect(m.timing(h, { subjects: [0, 1] })).toEqual(said);
  });

  it('with each stagger asked once a frame until its subject is met, without history', () => {
    const m = made();
    const a = target(m);
    let asked = 0;
    const h = m.cue({ patch: on(), anchor: { start: mark }, stagger: () => 10 * ++asked });
    for (const t of [0, 100]) m.sync(t);
    a.rate = 2;
    const said = m.timing(h, { subjects: [0, 1] });
    expect(m.timing(h, { subjects: [0, 1] })).toEqual(said);
    expect(asked).toBe(2);
    m.sync(400);
    for (const s of [1, 0]) m.probe(s);
    expect(asked).toBe(4);
    const met = m.timing(h, { subjects: [0, 1] });
    m.sync(410);
    expect(m.timing(h, { subjects: [0, 1] })).toEqual(met);
    expect(asked).toBe(4);
  });
});

it('waits while the mix stands still before its start', () => {
  const m = made();
  m.sync(0);
  m.rate = 0;
  expect(m.timing(m.cue({ patch: on(), start: 200 })).state).toBe('waiting');
});

describe('owners', () => {
  const under = (
    owner: Parameters<Mix<number, Pose>['owns']>[0],
    spec: Partial<VoiceSpec<number, Pose>>,
    m = made(),
  ) => m.timing(m.cue({ patch: on(), owner: m.owns(owner), ...spec }));

  it('cut what comes before they open, and leave the passes whole', () => {
    expect(under({ start: 1000, seek: 500 }, { start: 100, patch: on(1000) })).toMatchObject({
      plays: { from: 600, to: 1600 },
      shows: { from: 1000, to: 1600 },
      elapsed: 400,
    });
  });

  it('running back play a voice from its end, on through its start', () => {
    expect(under({ rate: -1, seek: 3000 }, { patch: on(1000), loop: 2, seek: 250 })).toMatchObject({
      rate: -1,
      shows: { from: 1250, to: 3250 },
      elapsed: 2000,
    });
    expect(under({ rate: -1, seek: 1000 }, { loop: true, start: 200 })).toMatchObject({
      plays: { from: -open, to: 800 },
      shows: { from: 0, to: 800 },
    });
  });

  it('that a ramp turns back just as they reach its start start it there', () => {
    for (const lead of [0, 150]) {
      const m = made();
      const owner = m.owns({ seek: -lead });
      const h = m.cue({ owner, patch: on(), start: 100 - lead, seek: 50 });
      m.sync(0);
      owner.ramp(-1, 400);
      const said = m.timing(h);
      expect(said.shows).toEqual({ from: 200, to: 341.4213562373095 });
      for (const t of [100, 200]) m.sync(t);
      expect(m.probe(0).x).toBe(1);
      expect(m.timing(h).shows).toEqual(said.shows);
      m.sync(341);
      expect(m.probe(0).x).toBe(1);
      m.sync(342);
      expect(m.probe(0).x).toBe(0);
    }
  });

  it('running back over a plateau held at its start start it there', () => {
    const remap = {
      window: [0, 400] as [number, number],
      length: 400,
      curve: (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2),
    };
    // Opened partway along the plateau, and just as it comes to it.
    for (const seek of [200, 300]) {
      const m = made();
      const h = m.cue({
        owner: m.owns({ rate: -1, seek, remap }),
        patch: on(),
        start: 100,
        seek: 200,
      });
      const said = m.timing(h);
      expect(said).toMatchObject({ state: 'shows', elapsed: 200 });
      expect(said.shows?.from).toBe(0);
      let last = 0;
      for (let t = 0; t < 700; t++) {
        m.sync(t);
        if (m.probe(0).x !== 0) last = t;
      }
      expect(Math.abs((said.shows?.to as number) - last)).toBeLessThanOrEqual(1);
    }
  });

  it('running back from at or before its start never start it', () => {
    for (const seek of [900, 1000])
      expect(under({ rate: -1, seek }, { start: 1000, seek: 250 }).state).toBe('never');
  });

  it('standing still hold it, or leave it waiting', () => {
    expect(under({ rate: 0, seek: 600 }, { start: 400 })).toMatchObject({
      rate: 0,
      pass: open,
      shows: { from: 0, to: open },
      elapsed: 200,
    });
    expect(under({ rate: 0, seek: 600 }, { start: 700 }).state).toBe('waiting');
  });

  it('stop what they hold once their own owner is back before their start', () => {
    const m = made();
    const outer = m.owns({ start: 100, rate: -1, seek: 600 });
    const inner = m.owns({ owner: outer, start: 200 });
    const h = m.cue({ owner: inner, patch: on(200), seek: 100 });
    expect(m.timing(h)).toMatchObject({
      plays: { from: 400, to: 600 },
      shows: { from: 400, to: 500 },
    });
  });

  it('say when they run what they hold, with no passes of their own', () => {
    const m = made();
    const outer = m.owns({ start: 100, anchor: { end: 700 } });
    const inner = m.owns({ owner: outer, start: 200 });
    const h = m.cue({ owner: inner, patch: on(), loop: 2 });
    expect(m.timing(inner)).toMatchObject({
      pass: undefined,
      plays: { from: 300, to: 1100 },
      shows: { from: 300, to: 700 },
      elapsed: 0,
      subjects: [],
    });
    expect(m.timing(h).shows).toEqual({ from: 300, to: 700 });
    expect(m.timing(m.owns({ start: 50 })).shows).toEqual({ from: 50, to: open });
  });

  it('bend a pass by an eased remap, and scale it by a straight one', () => {
    const remap = { window: [0, 1000] as [number, number], length: 500 };
    expect(under({ remap }, {})).toMatchObject({ rate: 2, pass: 200, shows: { from: 0, to: 200 } });
    const eased = under({ remap: { ...remap, curve: 'ease-in' } }, {});
    expect(eased.pass).toBeUndefined();
    expect(eased.shows?.to).toBeGreaterThan(200);
  });

  it('that are spans place it, and leave one they shed at its natural length', () => {
    const m = made();
    const owner = m.span({ duration: 500 });
    const a = m.cue({ owner, patch: on() });
    const b = m.cue({ owner, patch: on(), rate: 2, ballast: true });
    expect(m.timing(a)).toMatchObject({ skipped: false, shows: { from: 0, to: 400 } });
    expect(m.timing(b)).toMatchObject({
      state: 'never',
      skipped: true,
      rate: 2,
      pass: 200,
      plays: { from: 400, to: 600 },
    });
    expect(m.timing(owner).shows).toEqual({ from: 0, to: 500 });
  });

  it('that are arcs play each part through half the blend past its end', () => {
    const m = made();
    const arc = m.arc({
      blend: 100,
      hold: 300,
      enter: { patch: on(), loop: true, duration: 200 },
      active: { patch: on(), loop: true },
      exit: { patch: on(), loop: true, duration: 200 },
    });
    const ends = m.voices().flatMap((h) => (h === arc ? [] : [m.timing(h).shows?.to]));
    expect(ends).toEqual([250, 550, 700]);
    expect(m.timing(arc).shows).toEqual({ from: 0, to: 700 });
  });
});

describe('freezes', () => {
  it('are the voice’s own, over the one its owners give', () => {
    const m = made();
    const outer = m.owns({ freeze: 'before' });
    const inner = m.owns({ owner: outer });
    expect(m.timing(m.cue({ patch: on(), owner: inner }))).toMatchObject({
      freeze: 'before',
      ownersFreeze: 'before',
    });
    expect(m.timing(m.cue({ patch: on(), owner: inner, freeze: 'after' }))).toMatchObject({
      freeze: 'after',
      ownersFreeze: 'before',
    });
    expect(m.timing(m.cue({ patch: on(), freeze: 'both' }))).toMatchObject({
      freeze: 'both',
      ownersFreeze: undefined,
    });
  });

  it('do not apply to a motion', () => {
    const m = made();
    const owner = m.owns({ freeze: 'both' });
    const t = m.timing(
      m.cue({ owner, patch: tween<number, Pose>('x', { from: 0, to: 1, ms: 100 }) }),
    );
    expect([t.freeze, t.ownersFreeze]).toEqual([undefined, undefined]);
  });

  it('keep one that opens past its passes at the edge it freezes, for its clock to bring back', () => {
    const m = made();
    const h = m.cue({ patch: on(), seek: 500, freeze: 'after', start: 100 });
    m.sync(0);
    h.ramp(-1, 400);
    expect(m.timing(h)).toMatchObject({ state: 'shows', shows: { from: 600, to: 1000 } });
    for (const t of [100, 300, 700]) {
      m.sync(t);
      expect(m.probe(0).x).toBe(1);
    }
  });

  it('hold a frame outside the passes, which stay as they are', () => {
    const m = made();
    const h = m.cue({ patch: on(), start: 100, freeze: 'both' });
    expect(m.timing(h).shows).toEqual({ from: 100, to: 500 });
    for (const t of [0, 300, 900]) {
      m.sync(t);
      expect(m.probe(0).x).toBe(1);
      expect(m.timing(h).shows).toEqual({ from: 100, to: 500 });
    }
  });
});

it('throws for a handle from another mix', () => {
  const m = made();
  const n = made();
  n.cue({ patch: on() });
  expect(() => n.timing(m.cue({ patch: on() }))).toThrow(/handle this mix returned/);
  expect(() => m.timing({} as never)).toThrow(/handle this mix returned/);
});

describe('a child still to start as its owner runs back to 0', () => {
  /** When `timing` has the child start, asked as the ramp is set and through playback, and when it does. */
  function turned(over: number, nested: boolean) {
    const m = made();
    m.sync(0);
    const outer = nested ? m.owns({ seek: 100 }) : undefined;
    if (outer !== undefined) m.cue({ patch: on(), loop: true, owner: outer });
    const g = m.owns(outer === undefined ? { seek: 100 } : { owner: outer });
    m.cue({ patch: on(), loop: true, owner: g });
    const child = m.cue({ patch: on(50), owner: g, start: 200 });
    const runs = outer ?? g;
    runs.rate = -1;
    runs.ramp(1, over);
    const said: (number | undefined)[] = [];
    let began: number | undefined;
    for (let t = 0; t <= 1200; t += 5) {
      m.sync(t);
      if (began === undefined && child.state === 'live') began = t;
      if (began === undefined && t % 50 === 0 && child.state === 'pending')
        said.push(m.timing(child).shows?.from);
    }
    return { said, began, state: child.state };
  }

  it.each([
    ['touches 0', 400, false],
    ['dips below 0', 480, false],
    ['dips below 0, under another', 480, true],
  ])('starts where the clock comes back to it: %s', (_, over, nested) => {
    const { said, began } = turned(over, nested);
    expect(began).toBeDefined();
    expect(said.length).toBeGreaterThan(5);
    for (const from of said) {
      expect(from).toBeLessThanOrEqual(began as number);
      expect(from).toBeGreaterThan((began as number) - 5);
    }
  });

  it('never starts where the clock turns but stops short of it', () => {
    const m = made();
    m.sync(0);
    const g = m.owns({ seek: 100 });
    m.cue({ patch: on(), loop: true, owner: g });
    const child = m.cue({ patch: on(50), owner: g, start: 200 });
    g.rate = -1;
    g.ramp(1, 480);
    m.sync(300);
    g.ramp(0, 100);
    expect(m.timing(child).shows).toBeUndefined();
    for (let t = 305; t <= 900; t += 5) m.sync(t);
    expect(child.state).not.toBe('live');
    expect(m.timing(child).shows).toBeUndefined();
  });
});

describe('the rate a child runs at under an owner with an eased remap', () => {
  /** Slope 0.5 to the corner at 50, 1.5 from it to 100, and 1 outside. */
  const remap = {
    window: [0, 100] as [number, number],
    length: 100,
    curve: { linear: [0, 0.25, 1] },
  };
  const slopes = { 0: [1, 0.5], 50: [0.5, 1.5], 100: [1.5, 1] } as const;

  it.each([
    [0, 1],
    [50, 1],
    [100, 1],
    [50, -1],
    [100, -1],
  ] as const)('is the one it goes on at, its owner at %s at rate %s', (at, way) => {
    const [under, over] = slopes[at];
    for (const mixWay of [1, -1]) {
      const m = made({ history: { ms: 1e4, tape: createHistory } });
      m.sync(0);
      // 200 ms in, its clock reads `at`.
      const owner = m.owns({ rate: way, seek: at - way * 200, remap });
      const h = m.cue({ owner, patch: on(100), loop: true, freeze: 'both' });
      m.sync(200);
      m.rate = mixWay;
      const down = way * mixWay < 0;
      const t = m.timing(h);
      expect(t.rate).toBeCloseTo(way * mixWay * (down ? under : over), 9);
      // Straight on from here only where it moves away from the window.
      expect(t.pass).toBe(at === (down ? 0 : 100) ? 100 : undefined);
    }
  });

  it.each([
    [0, 1],
    [50, 1],
    [100, 1],
    [50, -1],
    [0, -1],
    [100, -1],
  ] as const)('is the one it came by once it has left, its owner at %s at rate %s', (at, way) => {
    const m = made();
    const owner = m.owns({ rate: way, seek: at - way * 40, remap });
    m.cue({ owner, patch: on(), loop: true });
    const h = m.cue({ owner, patch: on(1e4), rate: 1, loop: true });
    m.sync(0);
    h.fade({ at: 40, over: 0 });
    m.sync(40);
    m.sync(60);
    expect(h.state).toBe('done');
    const t = m.timing(h);
    expect(t.rate).toBeCloseTo(way * slopes[at][way > 0 ? 0 : 1], 9);
    expect(t.pass).toBe(at === (way > 0 ? 0 : 100) ? 1e4 : undefined);
  });

  it('has a pass length past the window, moving away from it', () => {
    const m = made();
    const eased = { window: [0, 400] as [number, number], length: 400, curve: 'ease-in' as const };
    const owner = m.owns({ remap: eased });
    const h = m.cue({ owner, patch: on(100), start: 500 });
    for (const t of [0, 450, 520, 700]) {
      m.sync(t);
      expect(m.timing(h)).toMatchObject({ rate: 1, pass: 100 });
    }
    expect(h.state).toBe('done');
  });
});

it('does not extend a pass for a fade begun before it', () => {
  const m = made();
  const h = m.cue({ patch: on(), seek: -200 });
  h.fade({ at: 100, over: 700 });
  expect(m.timing(h).shows).toEqual({ from: 200, to: 600 });
});

it('keeps the delay a parted subject played by', () => {
  const m = made();
  let calls = 0;
  const h = m.cue({ patch: on(), stagger: () => 100 * ++calls });
  m.sync(0);
  m.sync(150);
  m.probe(0);
  h.fade({ subject: 0, over: 0 });
  expect(m.timing(h, { subjects: [0] }).shows).toEqual({ from: 100, to: 150 });
  expect(calls).toBe(1);
});

it('cuts default timing at the fades of subjects it met', () => {
  const m = made();
  const h = m.cue({ patch: on(), stagger: (s) => s * 200 });
  m.sync(0);
  m.sync(250);
  m.probe(0);
  m.probe(1);
  h.fade({ subject: 1, over: 50 });
  expect(m.timing(h).shows).toEqual({ from: 0, to: 400 });
  m.sync(300);
  expect(m.timing(h).shows).toEqual({ from: 0, to: 400 });
  h.fade({ subject: 0, over: 0 });
  expect(m.timing(h).shows).toEqual({ from: 0, to: 300 });
  expect(m.timing(h).plays).toEqual({ from: 0, to: 600 });
});

it('includes met object subjects in default timing with lanes disabled', () => {
  const m = mix<{ delay: number }, Pose>({ x: sum() }, { lanes: false });
  const a = { delay: 0 };
  const b = { delay: 200 };
  const h = m.cue({
    patch: { form: 'fn', duration: 400, writes: ['x'], at: () => ({ x: 1 }) },
    stagger: (s) => s.delay,
  });
  m.sync(0);
  m.sync(250);
  m.probe(a);
  m.probe(b);
  h.fade({ subject: b, over: 50 });
  expect(m.timing(h).shows).toEqual({ from: 0, to: 400 });
});

it('omits a pass the paused mix has never reached', () => {
  const m = made();
  const h = m.cue({ patch: on(), seek: -100, subjects: [0] });
  m.sync(0);
  m.rate = 0;
  expect(m.timing(h)).toMatchObject({
    state: 'never',
    shows: undefined,
    plays: { from: 0, to: 0 },
    subjects: [{ subject: 0, delay: 0, from: 0, to: 0 }],
  });
});

it('dates pending starts and pass ends by the transport drive', () => {
  const m = made({ history: { ms: 1000, tape: createHistory } });
  const owner = m.owns({ start: 0 });
  const active = m.cue({ patch: on(), owner, start: 0 });
  const pending = m.cue({ patch: on(), owner, start: 300 });
  m.sync(0);
  m.sync(100);
  const stamp = (h: Handle<number>, mark: string) =>
    m.marks(-Infinity, Infinity).find((entry) => entry.voice === h.id && entry.mark === mark)
      ?.timestamp;
  m.rate = -1;
  expect(stamp(pending, 'start')).toBeUndefined();
  expect(m.timing(pending).state).toBe('waiting');
  expect(stamp(active, 'end')).toBeUndefined();
  expect(m.timing(active).plays?.to).toBe(Infinity);
  m.rate = 1;
  expect(m.timing(pending).plays?.from).toBe(stamp(pending, 'start'));
  expect(m.timing(active).plays?.to).toBe(stamp(active, 'end'));
});

it('lets a reducer read marks on the mix it reduces', () => {
  let m: ReturnType<typeof made>;
  let h: Handle<number> | undefined;
  const reduce = () => {
    if (h !== undefined) {
      expect(m.timing(h).state).toBe('shows');
      expect(m.when(0)).toBe(0);
      m.project(0);
    }
    return m.marks(0, 200).some((mark) => mark.name === 'still');
  };
  m = made({ reduce, history: { ms: 1000, tape: createHistory } });
  m.sync(0);
  expect(m.marks(0, 200)).toEqual([]);
  h = m.cue({ patch: on(), name: 'still', fade: { in: 50 } });
  expect(m.marks(0, 200)).toContainEqual(expect.objectContaining({ voice: h.id, mark: 'start' }));
  m.sync(0);
});

it('omits a planned start when the voice will leave first', () => {
  for (const arc of [false, true]) {
    const m = made();
    m.sync(0);
    const h = arc
      ? m.arc({ start: 500, hold: 300, active: { patch: on() } })
      : m.cue({ patch: on(), start: 500 });
    h.fade({ at: 400, over: 50 });
    const starts = () =>
      m.marks(0, 1000).filter((mark) => mark.voice === h.id && mark.mark === 'start');
    expect(starts()).toEqual([]);
    m.sync(420);
    expect(starts()).toEqual([]);
  }
});

it('reports an owner’s natural passes separately from its scheduled fade', () => {
  const m = made();
  const owner = m.owns({});
  m.cue({ owner, patch: on() });
  m.sync(0);
  owner.fade({ at: 100, over: 50 });
  for (const now of [0, 125, 150]) {
    m.sync(now);
    expect(m.timing(owner)).toMatchObject({
      plays: { from: 0, to: 400 },
      shows: { from: 0, to: 150 },
    });
  }
});

it('previews a looping voice with the same single pass as loop: false at cue', () => {
  const m = made();
  const h = m.cue({ patch: on(), loop: true });
  expect(m.timing(h, { loop: false })).toEqual(m.timing(h, { loop: 1 }));
});

it('clips a subject fade that would end after the last pass', () => {
  const m = made();
  const h = m.cue({ patch: on(), subjects: [0, 1] });
  m.sync(0);
  m.sync(350);
  h.fade({ subject: 0, over: 100 });
  expect(m.timing(h, { subjects: [0] }).shows).toEqual({ from: 0, to: 400 });
});

it('uses the mix pace at a pending opening during or after a ramp', () => {
  const m = made();
  m.sync(0);
  m.ramp(2, 100);
  expect(alone({ start: 50 }, m)).toMatchObject({ rate: 1.5, pass: undefined });
  expect(alone({ start: 300 }, m)).toMatchObject({ rate: 2, pass: 200 });
});

it.each(['mix', 'grandparent', 'owner', 'child'])(
  'reports a held pass under an eased remap with a paused %s',
  (paused) => {
    const m = made();
    m.sync(0);
    if (paused === 'mix') m.rate = 0;
    const grandparent = m.owns({ rate: paused === 'grandparent' ? 0 : 1 });
    const owner = m.owns({
      owner: grandparent,
      rate: paused === 'owner' ? 0 : 1,
      seek: 50,
      remap: { window: [0, 100], length: 100, curve: 'ease-in' },
    });
    const h = m.cue({ owner, patch: on(), rate: paused === 'child' ? 0 : 1 });
    expect(m.timing(h)).toMatchObject({ rate: 0, pass: Infinity });
  },
);

it('cues a child at the live owner’s negative clock reading', () => {
  const m = made();
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: on(1000) });
  m.sync(100);
  owner.seek(-100);
  const implicit = m.cue({ owner, patch: on() });
  const explicit = m.cue({ owner, patch: on(), start: -100 });
  expect(m.timing(implicit).plays).toEqual(m.timing(explicit).plays);
});

it.each([undefined, 70])('opens a pending ramp from rest backward with seek %s', (seek) => {
  const m = made();
  m.sync(0);
  const h = m.cue({
    patch: { ...on(100), at: (u) => ({ x: u }) },
    subjects: [0],
    start: 200,
    rate: 0,
    freeze: 'before',
    ...(seek === undefined ? {} : { seek }),
  });
  h.ramp(-1, 50);
  m.sync(200);
  expect(m.timing(h).elapsed).toBe(seek ?? 100);
  m.sync(225);
  expect(h.state).toBe('live');
  expect(m.probe(0).x).toBeGreaterThan(0);
});

it.each(['rate', 'ramp'] as const)(
  'plays an endless loop turned back by %s while it waits as it does off lanes',
  (how) => {
    const read = (lanes: boolean, turned: boolean) => {
      const m = made({ lanes, history: { ms: 10_000, tape: createHistory } });
      const h = m.cue({
        owner: m.owns({ rate: turned ? -0.5 : 1, start: 450, seek: 1375 }),
        patch: { ...on(100), at: (u) => ({ x: 1 + u }) },
        loop: true,
        rate: 0,
        subjects: [0, 3],
        start: 225,
      });
      const out: number[][] = [];
      const shows = () => out.push([0, 3].map((s) => m.probe(s).x));
      m.sync(0);
      // Read while it waits, as it is decided then whether it can run on a lane.
      shows();
      m.sync(100);
      if (how === 'rate') h.rate = -0.5;
      else h.ramp(-0.5, 50);
      for (let at = 110; at < 1000; at += 30) {
        m.sync(at);
        shows();
      }
      m.seek(50);
      shows();
      m.seek(900);
      shows();
      return out;
    };
    for (const turned of [false, true]) {
      const off = read(false, turned);
      expect(off.at(-1)?.[0]).toBeGreaterThan(0);
      read(true, turned).forEach((row, i) => {
        row.forEach((x, j) => {
          expect(x, `read ${i}`).toBeCloseTo(off[i]?.[j] as number);
        });
      });
    }
  },
);
