import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { level } from '../../../../src/engine/mix/signals/signals.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import type { Marked, TransportOptions } from '../../../../src/types.js';
import { spring } from '../../../../src/values/motion/motion.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

describe('a timestamp that is not a number', () => {
  it('is refused, and leaves the clock where it was', () => {
    const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }));
    m.sync(1000);
    expect(() => m.sync(Number.NaN)).toThrow(RangeError);
    expect(m.now).toBe(1000);
    m.sync(1016);
    expect(m.now).toBe(1016);
  });
});

describe('a ramp over a time that is not one', () => {
  it.each([Number.NaN, -1, Number.POSITIVE_INFINITY])('refuses %s, and keeps the rate', (over) => {
    const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }));
    m.sync(0);
    expect(() => m.ramp(2, over)).toThrow(RangeError);
    expect(m.rate).toBe(1);
  });
});

describe('a timestamp that is not finite', () => {
  it.each([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'refuses %s, and leaves the clock able to go on',
    (bad) => {
      const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }));
      m.sync(1000);
      expect(() => m.sync(bad)).toThrow(RangeError);
      expect(m.now).toBe(1000);
      m.sync(1016);
      expect(m.now).toBe(1016);
    },
  );
});

// Two kits that never fold together, as astv's flights and text runs.
interface Flight {
  u?: number;
}
interface Row {
  chars: number;
}
const FLIGHT = kit<Flight>({ u: last<number>() });
const ROWS = kit<Row>({ chars: sum() });

const fly = (ms: number) => patch<string, Flight>(ms, (phase) => ({ u: phase }), { writes: ['u'] });
const type = (ms: number) =>
  patch<string, Row>(ms, (phase) => ({ chars: Math.round(phase * 10) }), { writes: ['chars'] });

const starts = (t: { marks(from: number, to: number): Marked[] }, name: string) =>
  t
    .marks(0, 100_000)
    .filter((e) => e.name === name && e.mark === 'start')
    .map((e) => e.timestamp);

const stage = (history?: TransportOptions['history']) => {
  const t = transport({ history });
  const orbs = mix<string, Flight>(FLIGHT, { transport: t, name: 'orbs' });
  const runs = mix<string, Row>(ROWS, { transport: t, name: 'runs' });
  return { t, orbs, runs };
};

describe('transport', () => {
  it('moves every mix on it with one sync and one rate', () => {
    const { t, orbs, runs } = stage();
    orbs.cue({ patch: fly(400), subjects: ['f'], loop: false });
    runs.cue({ patch: type(400), subjects: ['r'], loop: false });
    t.sync(0);
    t.rate = 0.5;
    t.sync(400);
    expect(orbs.now).toBe(200);
    expect(runs.now).toBe(200);
    expect(orbs.probe('f').u).toBeCloseTo(0.5, 9);
    expect(runs.probe('r').chars).toBe(5);
  });

  it('moves its clock with no mix on it, so a voice cued in a mix joining later starts then', () => {
    const t = transport();
    t.sync(0);
    t.sync(100);
    expect(t.now).toBe(100);
    const m = mix<string, Row>(ROWS, { transport: t, name: 'late' });
    expect(m.now).toBe(100);
    const h = m.cue({ patch: type(1000), loop: false });
    t.sync(116);
    expect(h.elapsed).toBe(16);
  });

  it('answers time, when, and timestamp as every mix on it does', () => {
    const { t, orbs } = stage();
    expect(t.timestamp).toBeNaN();
    t.sync(1000);
    t.rebase();
    t.sync(1500);
    t.ramp(0.5, 200);
    t.sync(1600);
    expect(t.timestamp).toBe(1600);
    expect(t.timestamp).toBe(orbs.timestamp);
    for (const ts of [1600, 1650, 1800, 2400]) {
      expect(t.time(ts)).toBe(orbs.time(ts));
      expect(t.when(t.time(ts))).toBeCloseTo(ts, 9);
    }
    expect(t.time(1600)).toBe(t.now);
    t.rate = 0;
    expect(t.when(t.now + 1)).toBe(Number.POSITIVE_INFINITY);
  });

  it('throws when a mix on it is moved by itself', () => {
    const { orbs } = stage();
    expect(() => orbs.sync(0)).toThrow(/transport/);
    expect(() => orbs.rebase()).toThrow(/transport/);
    expect(() => orbs.ramp(1, 0)).toThrow(/transport/);
    expect(() => {
      orbs.rate = 0.5;
    }).toThrow(/transport/);
    expect(() => orbs.seek(0)).toThrow(/transport/);
    const t = transport();
    expect(() => mix(FLIGHT, { transport: t, history: { ms: 100 } })).toThrow(/history/);
  });

  it('lets an anchor wait on a voice in another mix through a named score', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'f12', score: 'step:12', tags: ['motion'], loop: false });
    runs.cue({
      patch: type(200),
      name: 'r12',
      score: 'step:12',
      tags: ['motion'],
      loop: false,
      anchor: { start: { after: { score: 'step:12', name: 'f12' } } },
    });
    t.sync(10);
    expect(starts(runs, 'r12')).toEqual([300]);
  });

  it('keeps a bare name inside its own mix', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'line', loop: false });
    runs.cue({
      patch: type(200),
      name: 'caret',
      loop: false,
      anchor: { start: { after: 'line' } },
    });
    t.sync(10);
    expect(starts(runs, 'caret')).toEqual([]);
    runs.cue({ patch: type(500), name: 'line', loop: false });
    t.sync(20);
    expect(starts(runs, 'caret')).toEqual([510]);
  });

  it.each([
    ['the first mix', 'orbs'],
    ['a later mix', 'runs'],
  ] as const)('starts a voice in %s on a mark announced as now, without history', (_, which) => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    const on = { orbs, runs }[which] as typeof runs;
    if (which === 'orbs')
      orbs.cue({
        patch: fly(100),
        name: 'go-on',
        loop: false,
        anchor: { start: { after: { score: 's', name: 'go' } } },
      });
    else
      runs.cue({
        patch: type(100),
        name: 'go-on',
        loop: false,
        anchor: { start: { after: { score: 's', name: 'go' } } },
      });
    t.sync(10);
    t.announce('go', { score: 's' });
    t.sync(20);
    expect(starts(on, 'go-on')).toEqual([10]);
  });

  it("waits on a step's motion across mixes and an announced mark, as astv's rail does", () => {
    const { t, orbs, runs } = stage();
    const rail = mix<string, Row>(ROWS, { transport: t, name: 'rail' });
    t.sync(0);
    rail.cue({ patch: type(1000), name: 'hold', score: 'step:12', loop: false });
    orbs.cue({ patch: fly(600), score: 'step:12', tags: ['motion'], loop: false });
    rail.cue({
      patch: type(100),
      name: 'step13',
      score: 'step:13',
      loop: false,
      anchor: {
        start: {
          all: [
            { after: { score: 'step:12', name: 'hold' } },
            {
              of: { score: 'step:12', tag: 'motion', resolver: 'latest' },
              mark: 'coast',
              by: 200,
            },
            { with: { score: 'step:12', name: 'built' } },
          ],
        },
      },
    });
    t.sync(100);
    // A text run lands late in the step and freezes on its last frame.
    runs.cue({
      patch: type(1200),
      score: 'step:12',
      tags: ['motion'],
      loop: false,
      freeze: 'both',
      start: 100,
    });
    t.sync(200);
    expect(starts(t, 'step13')).toEqual([]);
    t.announce('built', { score: 'step:12', at: 500 });
    t.sync(300);
    expect(starts(t, 'step13')).toEqual([1500]);
  });

  it.each([
    ['under history', true],
    ['without history', false],
  ])(
    'answers an anchor on a score as a read of every voice would, as voices come, change and go, %s',
    (_, kept) => {
      const resolvers = ['earliest', 'latest', 'first', 'last'] as const;
      const marks = ['start', 'coast', 'end'] as const;
      const { t, orbs, runs } = stage(kept ? { ms: 2000, tape } : undefined);
      t.sync(0);
      // Each waits pending for good, its start the anchor's answer moved far ahead.
      const BY = 1_000_000;
      for (const resolver of resolvers)
        for (const mark of marks)
          runs.cue({
            patch: type(100),
            name: `${resolver} ${mark}`,
            loop: false,
            anchor: { start: { of: { score: 's', tag: 'motion', resolver }, mark, by: BY } },
          });
      const expected = (resolver: (typeof resolvers)[number], mark: (typeof marks)[number]) => {
        const all = t
          .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
          .filter((e) => e.score === 's' && e.tags.includes('motion') && e.mark === mark);
        if (all.length === 0) return undefined;
        const by = (f: (a: Marked, b: Marked) => number) => (all.sort(f)[0] as Marked).timestamp;
        const at =
          resolver === 'earliest'
            ? by((a, b) => a.timestamp - b.timestamp)
            : resolver === 'latest'
              ? by((a, b) => b.timestamp - a.timestamp)
              : resolver === 'first'
                ? by((a, b) => (a.voice as number) - (b.voice as number))
                : by((a, b) => (b.voice as number) - (a.voice as number));
        return at + BY;
      };
      const placed = (name: string) =>
        t
          .marks(BY, Number.POSITIVE_INFINITY)
          .filter((e) => e.name === name && e.mark === 'start')
          .map((e) => e.timestamp);
      const check = () => {
        for (const resolver of resolvers)
          for (const mark of marks) {
            // A voice faded before its last pass never coasts, which `first` and `last` answer as
            // unknown, and a list of marks cannot show.
            if (mark === 'coast' && (resolver === 'first' || resolver === 'last')) continue;
            const want = expected(resolver, mark);
            if (want !== undefined)
              expect([resolver, mark, placed(`${resolver} ${mark}`)]).toEqual([
                resolver,
                mark,
                [want],
              ]);
          }
      };
      const next = (() => {
        let s = 7;
        return () => {
          s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
          return s / 2 ** 32;
        };
      })();
      let now = 0;
      const live: ReturnType<typeof orbs.cue>[] = [];
      const run = (frames: number) => {
        for (let f = 0; f < frames; f++) {
          now += 16;
          // Some long, some short, so the one that finishes last is often not the last cued.
          if (f % 5 === 0)
            live.push(
              orbs.cue({
                patch: fly(50 + Math.floor(next() * 900)),
                score: 's',
                tags: ['motion'],
                loop: false,
                // Retired frames after its fade begins, not in the same sync.
                fade: { out: 120 },
              }),
            );
          // The host retimes or fades one in flight now and then, which moves its marks.
          if (f % 5 === 2 && live.length > 0) {
            const h = live[Math.floor(next() * live.length)];
            if (next() < 0.5) h?.ramp(0.5 + next(), 100);
            else h?.fade({ over: 50 });
          }
          if (f % 7 === 0)
            orbs.cue({ patch: fly(100), score: 'other', tags: ['motion'], loop: false });
          t.sync(now);
          // A retime reaches the anchors waiting on it at the next sync.
          if (f % 10 === 0 || f % 5 === 3) check();
        }
      };
      run(400);
      if (!kept) return;
      t.seek(now - 1200);
      check();
      run(200);
    },
  );

  it('lists every mix and every announced mark, each naming its mix', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'f', loop: false });
    runs.cue({ patch: type(300), name: 'r', loop: false, start: 100 });
    runs.announce('local', { at: 50 });
    t.announce('shared', { score: 's', at: 60 });
    const marks = t.marks(0, 10_000);
    expect(marks.filter((m) => m.mark === 'start').map((m) => [m.name, m.mix])).toEqual([
      ['f', 'orbs'],
      ['r', 'runs'],
    ]);
    expect(marks.filter((m) => m.mark === undefined).map((m) => [m.name, m.mix])).toEqual([
      ['local', 'runs'],
      ['shared', undefined],
    ]);
    // A mix sees announcements on named scores and on its own unnamed one.
    expect(
      orbs
        .marks(0, 10_000)
        .filter((m) => m.mark === undefined)
        .map((m) => m.name),
    ).toEqual(['shared']);
    expect(() => t.announce('x', {} as { score: string })).toThrow(/named score/);
  });

  it('reads ahead across mixes, so an anchor on another mix answers in a projection', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'f', score: 's', subjects: ['f'], loop: false });
    runs.cue({
      patch: type(200),
      subjects: ['r'],
      loop: false,
      freeze: 'after',
      anchor: { start: { after: { score: 's', name: 'f' } } },
    });
    const p = t.project(400);
    expect(p.of(runs).probe('r').chars).toBe(5);
    expect(runs.project(400).probe('r').chars).toBe(5);
    expect(p.of(orbs).probe('f').u).toBeUndefined();
  });

  it('is inert only when every mix is, and wakes on a cue in any', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    let woke = 0;
    t.onWake(() => {
      woke++;
    });
    orbs.cue({ patch: fly(100), subjects: ['f'], loop: false });
    expect(woke).toBe(1);
    runs.cue({ patch: type(100), subjects: ['r'], loop: false });
    expect(woke).toBe(1);
    t.sync(16);
    expect(t.inert).toBe(false);
    t.sync(500);
    expect(t.inert).toBe(true);
    runs.cue({ patch: type(100), subjects: ['r'], loop: false });
    expect(woke).toBe(2);
    expect(t.inert).toBe(false);
  });

  it('holds a pending start back for a voice cued at its moment, before the sync', () => {
    for (const order of ['cue-then-sync', 'sync-then-cue'] as const) {
      const { t, orbs, runs } = stage();
      t.sync(0);
      orbs.cue({ patch: fly(300), score: 's', tags: ['motion'], loop: false });
      runs.cue({
        patch: type(100),
        name: 'next',
        loop: false,
        anchor: { start: { after: { score: 's', tag: 'motion', resolver: 'latest' } } },
      });
      t.sync(200);
      const late = () =>
        orbs.cue({ patch: fly(500), score: 's', tags: ['motion'], loop: false, start: 300 });
      if (order === 'cue-then-sync') {
        late();
        t.sync(300);
        expect(starts(t, 'next')).toEqual([800]);
      } else {
        t.sync(300);
        late();
        t.sync(316);
        expect(starts(t, 'next')).toEqual([300]);
      }
    }
  });

  it('plays a late mix voice with an earlier start partway', () => {
    const t = transport();
    t.sync(0);
    t.sync(500);
    const late = mix<string, Flight>(FLIGHT, { transport: t, name: 'late' });
    late.cue({ patch: fly(1000), subjects: ['f'], loop: false, start: 0 });
    t.sync(516);
    expect(late.probe('f').u).toBeCloseTo(0.516, 9);
  });

  it('seeks every mix back in step, and plays calls across them again in order', () => {
    const { t, orbs, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    t.sync(100);
    orbs.cue({ patch: fly(300), name: 'f', score: 's', subjects: ['f'], loop: false });
    t.sync(150);
    runs.cue({
      patch: type(200),
      name: 'r',
      subjects: ['r'],
      loop: false,
      anchor: { start: { after: { score: 's', name: 'f' } } },
    });
    t.sync(700);
    const before = t.marks(0, 10_000);
    t.seek(50);
    expect(orbs.voices()).toHaveLength(0);
    expect(runs.voices()).toHaveLength(0);
    // The host's clock reads on from the seek: 1350 is mix time 700 again, 650 later on the host.
    t.sync(1350);
    expect(orbs.now).toBe(700);
    expect(t.marks(650, 10_650).map((m) => ({ ...m, timestamp: m.timestamp - 650 }))).toEqual(
      before,
    );
    t.seek(500);
    expect(runs.probe('r').chars).toBe(5);
  });

  for (const lanes of [true, false])
    it(`lands a stirred mix on a rebase's sync whose host time holds a call, on replay too${lanes ? '' : ', without lanes'}`, () => {
      const K = kit<{ x: number }>({ x: sum() });
      const wave = patch<string, { x: number }>(400, (ph) => ({ x: Math.sin(ph * 6.28 + 1) }), {
        writes: ['x'],
      });
      const t = transport({ history: { ms: 10_000, tape } });
      const a = mix<string, { x: number }>(K, { transport: t, lanes });
      const b = mix<string, { x: number }>(K, { transport: t, lanes });
      t.sync(0);
      const span = b.span({ rate: 0.5, duration: 300, order: 'together' });
      const seqs: number[] = [];
      // Host times; the last frame is a rebase's, where the mix clock stands still.
      const hosts = [16, 104, 404];
      const frame = (host: number, f: number, play: boolean) => {
        if (f === 2) t.rebase();
        t.sync(host);
        if (play && f === 1) b.blend([{ patch: wave }], () => 1, { owner: span, loop: 2 });
        if (play && f === 2) a.cue({ patch: wave });
        seqs.push(t.seq);
        return b.probe('s').x;
      };
      const shown = hosts.map((h, f) => frame(h, f, true));
      // A child the span's fit skips shows its last frame in the frame it is cued in, and no more.
      expect(shown[1]).not.toBe(0);
      expect(shown[2]).toBe(0);
      t.seek({ frame: seqs[0] as number });
      const again = [b.probe('s').x];
      // The host's clock reads on from the seek.
      let host = 404;
      for (let f = 1; f < hosts.length; f++) {
        host += (hosts[f] as number) - (hosts[f - 1] as number);
        again.push(frame(host, f, false));
      }
      expect(again).toEqual(shown);
    });

  it('branches the whole tape on a call after a seek back', () => {
    const { t, orbs, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    t.sync(100);
    orbs.cue({ patch: fly(300), name: 'f', subjects: ['f'], loop: false });
    t.sync(200);
    runs.cue({ patch: type(300), name: 'r', subjects: ['r'], loop: false });
    t.sync(300);
    t.seek(50);
    runs.cue({ patch: type(300), name: 'other', subjects: ['r'], loop: false });
    t.sync(1000);
    expect(orbs.voices()).toHaveLength(0);
    expect(starts(t, 'f')).toEqual([]);
    expect(starts(t, 'r')).toEqual([]);
  });

  it('puts a dropped mix back on a seek before the drop, under history', () => {
    const { t, orbs, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    runs.cue({ patch: type(100), subjects: ['r'], loop: false, freeze: 'after' });
    t.sync(100);
    t.drop(runs);
    expect(() => runs.cue({ patch: type(100) })).toThrow(/dropped/);
    expect(t.marks(0, 10_000).some((m) => m.mix === 'runs')).toBe(false);
    t.sync(400);
    t.seek(50);
    expect(runs.probe('r').chars).toBe(5);
    expect(t.marks(0, 10_000).some((m) => m.mix === 'runs')).toBe(true);
    t.sync(420);
    expect(orbs.now).toBe(70);
    expect(runs.probe('r').chars).toBe(7);
    // Playing past mix time 100 drops it again.
    t.sync(500);
    expect(() => runs.cue({ patch: type(100) })).toThrow(/dropped/);
    expect(t.marks(0, 10_000).some((m) => m.mix === 'runs')).toBe(false);
  });

  it('refuses a mute, a drop and a handle write on a dropped mix', () => {
    const { t, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    const h = runs.cue({ patch: type(1000), subjects: ['r'], loop: false });
    const moving = runs.cue({ patch: spring<string, Row>('chars', { to: 5 }), subjects: ['r'] });
    t.sync(100);
    t.drop(runs);
    expect(() => runs.mute()).toThrow(/dropped/);
    expect(() => runs.drop('r')).toThrow(/dropped/);
    expect(() => {
      h.weight = 0.5;
    }).toThrow(/dropped/);
    expect(() => h.fade()).toThrow(/dropped/);
    expect(h.state).not.toBe('done');
    expect(() => moving.to('r', 5)).toThrow(/dropped/);
    expect(() => moving.push('r', 5)).toThrow(/dropped/);
    expect(() => moving.set('r', 5)).toThrow(/dropped/);
    // A call this kind of voice never takes says so first, as it does in every phase.
    expect(() => h.to('r', 5)).toThrow(/needs a voice playing/);
  });

  for (const lanes of [true, false])
    it(`reads a dropped mix as it stood at the drop, a seek after it too (lanes ${lanes})`, () => {
      const drift = patch<string, { x: number }, { x: number }>(
        0,
        (_p, _s, st) => ({ x: st.state.x }),
        {
          writes: ['x'],
          state: () => ({ x: 0 }),
          step: (s, dt) => {
            s.x += (50 - s.x) * Math.min(1, dt / 200);
          },
        },
      );
      const K = kit<{ x: number }>({ x: sum() });
      const t = transport({ history: { ms: 1e6, every: 50, tape } });
      mix<string, { x: number }>(K, { transport: t, name: 'a', stepMs: 4, lanes });
      const b = mix<string, { x: number }>(K, { transport: t, name: 'b', stepMs: 4, lanes });
      const shown: number[] = [];
      const seqs: number[] = [];
      for (const h of [0, 16, 32, 48, 64, 80]) {
        t.sync(h);
        if (h === 0) b.cue({ patch: drift, subjects: ['s'] });
        if (h === 48) t.drop(b);
        seqs.push(t.seq);
        shown.push(b.probe('s').x);
      }
      expect(b.now).toBe(48);
      expect(shown[4]).toBe(shown[3]);
      expect(shown[5]).toBe(shown[3]);
      t.seek({ frame: seqs[4] as number });
      expect(b.probe('s').x).toBe(shown[4]);
      t.seek({ frame: seqs[2] as number });
      expect(b.now).toBe(32);
      expect(b.probe('s').x).toBe(shown[2]);
    });

  it('wakes its listeners when a host call follows a sleep while running back', () => {
    const t = transport({ history: { ms: 10_000, tape } });
    const runs = mix<string, Row>(ROWS, { transport: t, name: 'runs' });
    let wakes = 0;
    t.onWake(() => wakes++);
    t.sync(0);
    for (let k = 1; k <= 10; k++) t.sync(k * 16);
    runs.cue({ patch: type(100), subjects: ['r'], loop: false });
    for (let k = 11; k <= 30; k++) t.sync(k * 16);
    t.rate = -2;
    let k = 31;
    for (; k < 200 && !t.inert; k++) t.sync(k * 16);
    expect(t.inert).toBe(true);
    const before = wakes;
    t.rate = 1;
    expect(wakes).toBe(before + 1);
  });

  it('lets a dropped mix go for good without history', () => {
    const { t, runs } = stage();
    t.sync(0);
    runs.cue({ patch: type(1000), subjects: ['r'], loop: false });
    t.drop(runs);
    expect(t.marks(0, 10_000)).toEqual([]);
    expect(() => runs.mute()).toThrow(/was dropped from its transport/);
    expect(() => t.drop(runs)).not.toThrow();
    expect(() => transport().drop(runs)).toThrow(/not on this transport/);
  });

  it('keeps the tape to what history reaches, give or take its pruning step', () => {
    const { t, orbs } = stage({ ms: 2000, tape });
    t.sync(0);
    for (let k = 1; k <= 600; k++) {
      orbs.cue({ patch: fly(10), subjects: [`f${k}`], loop: false });
      t.sync(k * 16);
    }
    const kept = (t as unknown as { tape: { undoDepth(): number } }).tape.undoDepth();
    // A call a frame for 2 s is 125; the step lets go of them a second at a time.
    expect(kept).toBeGreaterThanOrEqual(125);
    expect(kept).toBeLessThanOrEqual(125 + 63);
    // Still sought within reach after the tape let go of what came before it.
    expect(() => t.seek(600 * 16 - 1500)).not.toThrow();
  });

  it('reaches its first sync with history that never lets go', () => {
    const { t, orbs } = stage({ ms: Number.POSITIVE_INFINITY, tape });
    t.sync(0);
    orbs.cue({ patch: fly(100), subjects: ['f'], loop: false });
    for (let k = 1; k <= 100; k++) t.sync(k * 1000);
    t.seek(50);
    expect(orbs.probe('f').u).toBeCloseTo(0.5, 9);
  });

  it('finds a voice cued on a score by a mix an earlier read found holding nothing there', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    orbs.cue({ patch: fly(100), name: 'a', score: 's', loop: false });
    t.sync(200);
    // Nothing on 's' is named 'z', so this waits, reading 's' every frame after 'a' has gone.
    runs.cue({
      patch: type(100),
      name: 'w',
      loop: false,
      anchor: { start: { after: { score: 's', name: 'z' } } },
    });
    t.sync(210);
    orbs.cue({ patch: fly(100), name: 'b', score: 's', loop: false });
    runs.cue({
      patch: type(100),
      name: 'w2',
      loop: false,
      anchor: { start: { after: { score: 's', name: 'b' } } },
    });
    t.sync(220);
    expect(starts(runs, 'w2')).toEqual([310]);
  });

  it('finds the voices on a score of a mix put back by a seek before its drop', () => {
    const { t, orbs, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'f', score: 's', subjects: ['f'], loop: false });
    t.sync(20);
    t.drop(orbs);
    t.sync(40);
    t.seek(10);
    runs.cue({
      patch: type(100),
      name: 'w',
      loop: false,
      anchor: { start: { after: { score: 's', name: 'f' } } },
    });
    t.sync(50);
    const end = t.marks(0, 10_000).find((m) => m.name === 'f' && m.mark === 'end');
    expect(starts(runs, 'w')).toEqual([end?.timestamp]);
  });

  it('reads back a mix dropped after the time read, as a seek there puts it back', () => {
    const { t, orbs, runs } = stage({ ms: 10_000, tape });
    t.sync(0);
    orbs.cue({ patch: fly(300), name: 'f', score: 's', subjects: ['f'], loop: false });
    runs.cue({
      patch: type(100),
      subjects: ['r'],
      loop: false,
      anchor: { start: { after: { score: 's', name: 'f' } } },
    });
    t.sync(150);
    t.sync(350);
    t.drop(orbs);
    t.sync(500);
    const read = (at: number) => {
      const p = t.project(at);
      return [p.of(orbs).probe('f').u, p.of(runs).probe('r').chars];
    };
    const back = [read(150), read(350), read(200)];
    t.seek(350);
    const sought = [[orbs.probe('f').u, runs.probe('r').chars]];
    t.seek(150);
    sought.unshift([orbs.probe('f').u, runs.probe('r').chars]);
    expect(back).toEqual([
      [0.5, 0],
      [undefined, 5],
      [2 / 3, 0],
    ]);
    expect(back.slice(0, 2)).toEqual(sought);
  });

  it('finds the voices on a score of a mix a seek pages back in', async () => {
    const f = () => ({ patch: fly(100), name: 'f', score: 's', subjects: ['f'], loop: false });
    const t = transport({ history: { ms: 100, every: 50, tape, store: memoryStore(), revive: f } });
    const orbs = mix<string, Flight>(FLIGHT, { transport: t, name: 'orbs' });
    const runs = mix<string, Row>(ROWS, { transport: t, name: 'runs' });
    t.sync(0);
    orbs.cue({ ...f(), as: { kind: 'f', data: {} } });
    // Waits on 's' every frame, after history has paged 'f' out.
    runs.cue({
      patch: type(100),
      subjects: ['r'],
      loop: false,
      anchor: { start: { after: { score: 's', name: 'z' } } },
    });
    for (let k = 1; k <= 40; k++) t.sync(k * 16);
    await t.prepare(50);
    t.seek(50);
    runs.cue({
      patch: type(100),
      name: 'w',
      subjects: ['r'],
      loop: false,
      anchor: { start: { after: { score: 's', name: 'f' } } },
    });
    t.sync(660);
    const end = t.marks(0, 10_000).find((m) => m.name === 'f' && m.mark === 'end');
    expect(starts(runs, 'w')).toEqual([end?.timestamp]);
  });
});

describe('a mix on a transport whose history keeps inputs', () => {
  it('reads back what an input signal read, as a mix keeping its own does', () => {
    const wave = patch<string, Row>(400, (phase) => ({ chars: Math.sin(phase * 2 * Math.PI) }), {
      writes: ['chars'],
    });
    const history = { ms: 5000, inputs: true };
    const run = (shared: boolean) => {
      const knob = level<string>(0.2);
      const t = shared ? transport({ history }) : null;
      const m =
        t === null
          ? mix<string, Row>(ROWS, { history })
          : mix<string, Row>(ROWS, { transport: t, name: 'm' });
      m.cue({ patch: wave, weight: slew(knob, { riseMs: 100, fallMs: 100 }) });
      const seen = new Map<number, number>();
      for (let at = 0; at <= 1000; at += 20) {
        (t ?? m).sync(at);
        if (at === 200) knob.set(0.9);
        if (at === 600) knob.set(0.4);
        seen.set(at, m.probe('a').chars);
      }
      return { m, seen };
    };
    for (const shared of [false, true]) {
      const { m, seen } = run(shared);
      for (const at of [220, 260, 640]) {
        expect(m.project(at).probe('a').chars).toBe(seen.get(at));
        expect(m.project(at).assess('a').chars).toBe('exact');
      }
    }
  });
});

describe('transport membership and frame boundaries', () => {
  it('refuses a new mix on a bare reverse clock and inverts the bare clock', () => {
    const t = transport();
    t.sync(100);
    t.rate = -1;
    expect(t.time(110)).toBe(90);
    expect(t.when(90)).toBe(110);
    expect(() => mix(ROWS, { transport: t })).toThrow(/only under history with a tape/);
    t.sync(110);
    expect(t.now).toBe(90);
    t.rate = 1;
    expect(() => mix(ROWS, { transport: t })).not.toThrow();
  });

  it('wakes the clock when its last sleeping mix is dropped', () => {
    const t = transport();
    const m = mix(ROWS, { transport: t });
    t.sync(0);
    expect(t.inert).toBe(true);
    let wakes = 0;
    t.onWake(() => wakes++);
    t.drop(m);
    expect(t.inert).toBe(false);
    expect(wakes).toBe(1);
  });

  it.each([0, 50])('counts played time from %s to a replayed drop', (from) => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    t.sync(100);
    t.drop(runs);
    t.sync(200);
    t.seek(from);
    const played = runs.played;
    t.sync(400);
    expect(runs.now).toBe(100);
    expect(runs.time(350)).toBe(100);
    expect(runs.when(100)).toBe(300 - from);
    expect(runs.played - played).toBe(100 - from);
  });

  it.each([
    [false, undefined, 100],
    [true, undefined, 50],
    [false, 125, 100],
    [false, 40, 40],
  ])('counts played from a replayed join (dropped %s, cap %s)', (drops, maxDt, played) => {
    const t = transport({ history: { ms: 1000, tape } });
    const host = mix(ROWS, { transport: t });
    let made = mix(ROWS, { transport: t });
    t.sync(0);
    t.sync(200);
    host.call('make a mix', () => {
      made = mix(ROWS, { transport: t, maxDt });
    });
    t.sync(250);
    if (drops) t.drop(made);
    t.sync(300);
    t.seek(100);
    t.sync(500);
    expect(made.played).toBe(played);
  });

  it('restores a mix at its drop frame and replays that drop on the next advance', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    runs.announce('present');
    t.sync(100);
    const frame = t.seq;
    t.drop(runs);
    t.sync(200);
    t.seek({ frame });
    expect(t.marks(0, 1000).some((mark) => mark.name === 'present')).toBe(true);
    expect(runs.seq).toBe(t.seq);
    t.sync(300);
    expect(() => runs.cue({ patch: type(100) })).toThrow(/dropped/);
  });

  it('records a drop before a booking cancellation can seek back over it', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    runs.announce('present');
    const frame = t.seq;
    let canceled = 0;
    runs.book({
      clock: () => 0,
      ahead: 1000,
      late: 0,
      take(item) {
        if ('hit' in item || item.name !== 'future') return;
        return {
          cancel: () => {
            if (canceled++ === 0) t.seek({ frame });
          },
        };
      },
    });
    runs.announce('future', { at: 500 });
    t.sync(100);
    t.drop(runs);
    expect(canceled).toBe(1);
    expect(t.now).toBe(0);
    expect(t.marks(0, 1000).some((mark) => mark.name === 'present')).toBe(true);
    t.sync(250);
    expect(() => runs.cue({ patch: type(100) })).toThrow(/dropped/);
  });

  it('does not wake a dropped mix when cancellation writes one of its waiting inputs', () => {
    const { t, runs } = stage();
    const weight = level(1);
    runs.cue({
      patch: keys<string, Row>(100, [
        { at: 0, delta: { chars: 1 } },
        { at: 1, delta: { chars: 1 } },
      ]),
      freeze: 'after',
      weight,
    });
    let canceled = 0;
    let host = 0;
    runs.book({
      clock: () => host,
      ahead: 1000,
      late: 0,
      take(item) {
        if ('hit' in item || item.name !== 'future') return;
        return {
          cancel: () => {
            canceled++;
            weight.set(0.5);
          },
        };
      },
    });
    runs.announce('future', { at: 500 });
    t.sync(0);
    host = 200;
    t.sync(host);
    runs.probe('r');
    host = 210;
    t.sync(host);
    expect(canceled).toBe(0);
    expect(t.inert).toBe(true);
    let wakes = 0;
    runs.onWake(() => wakes++);
    t.drop(runs);
    expect(canceled).toBe(1);
    expect(wakes).toBe(0);
  });

  it('notifies the next mix when the first wake listener drops its own mix', () => {
    const { t, orbs, runs } = stage();
    t.sync(0);
    const wakes: string[] = [];
    orbs.onWake(() => {
      wakes.push('orbs');
      t.drop(orbs);
    });
    runs.onWake(() => wakes.push('runs'));
    t.rate = 2;
    expect(wakes).toEqual(['orbs', 'runs']);
  });

  it('does not pass a dropped mix to its second booker', () => {
    const { t, runs } = stage();
    const taken: string[] = [];
    runs.book({
      clock: () => 0,
      ahead: 1000,
      late: 0,
      take() {
        taken.push('first');
        t.drop(runs);
      },
    });
    runs.book({
      clock: () => 0,
      ahead: 1000,
      late: 0,
      take: () => {
        taken.push('second');
      },
    });
    runs.announce('future', { at: 500 });
    t.sync(0);
    expect(taken).toEqual(['first']);
  });

  it('releases dropped mixes as paused history frames expire', () => {
    const t = transport({ history: { ms: 1 } }) as Transport;
    t.rate = 0;
    for (let at = 0; at < 100; at++) {
      t.sync(at);
      t.drop(mix(ROWS, { transport: t }));
    }
    expect(t.dropped.length).toBeLessThan(40);
    expect(t.dropped.at(-1)?.seq).toBe(t.seq);
  });

  it('replays a cue on a repeated host timestamp after seeking to the preceding frame', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(100);
    const frame = t.seq;
    t.sync(100);
    runs.cue({ patch: type(100), name: 'again' });
    t.sync(120);
    t.seek({ frame });
    expect(starts(t, 'again')).toEqual([]);
    t.sync(120);
    expect(starts(t, 'again')).toHaveLength(1);
    expect(t.now).toBe(100);
  });

  it('replays later paused cues after the host explicitly pauses the drive', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    t.sync(100);
    t.rate = 0;
    t.sync(120);
    const frame = t.seq;
    t.sync(150);
    runs.cue({ patch: type(100), name: 'again' });
    t.sync(170);
    t.seek({ frame });
    t.rate = 0;
    t.sync(180);
    expect(starts(t, 'again')).toEqual([]);
    t.sync(200);
    expect(starts(t, 'again')).toHaveLength(1);
    expect(t.now).toBe(100);
  });

  it('keeps a rebased reverse drive awake through its first held sync', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    runs.cue({ patch: type(1000), loop: true });
    t.sync(100);
    t.rate = 0;
    t.sync(120);
    t.rate = -1;
    t.rebase();
    t.sync(200);
    expect(t.now).toBe(100);
    expect(t.inert).toBe(false);
    t.sync(210);
    expect(t.now).toBe(90);
  });

  it('keeps the newest rate when a deferred rate is followed by a live drive edit', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.sync(0);
    t.sync(100);
    runs.cue({ patch: type(1000) });
    t.sync(200);
    t.rate = -1;
    t.sync(400);
    t.sync(401);
    expect(t.inert).toBe(true);
    t.rate = 1;
    mix(ROWS, { transport: t });
    t.rate = 2;
    t.sync(420);
    expect(t.rate).toBe(2);
  });

  it('does not reanchor a clock when a sleeping edit was taken back', () => {
    const { t, runs } = stage({ ms: 1000, tape });
    t.rate = 0;
    t.sync(0);
    const h = runs.cue({ patch: type(400), loop: true });
    t.sync(10);
    const before = t.seq;
    t.sync(20);
    expect(t.inert).toBe(true);
    h.rate = 2;
    t.seek({ frame: before });
    runs.announce('branch');
    t.seek(50);
    expect(h.elapsed).toBe(50);
  });
});

it('keeps an empty paused transport awake for a recorded announcement', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  t.rate = 0;
  t.sync(100);
  const frame = t.seq;
  t.sync(200);
  t.announce('later', { score: 'main' });
  t.seek({ frame });
  t.sync(200);
  expect(t.replaysAt).toBeGreaterThan(200);
  expect(t.inert).toBe(false);
});

it('wakes every sleeping mix when a rate listener drops its own mix', () => {
  const t = transport();
  const a = mix(ROWS, { transport: t });
  const b = mix(ROWS, { transport: t });
  t.sync(0);
  expect(t.inert).toBe(true);
  a.onWake(() => t.drop(a));
  let wakes = 0;
  b.onWake(() => wakes++);
  t.rate = 2;
  expect(wakes).toBe(1);
});

it('samples a changed owner weight on a rebased frame even when mix time stands', () => {
  const t = transport();
  const m = mix<string, Row>(ROWS, { transport: t });
  t.sync(0);
  let weight = 1;
  const owner = m.span({ duration: 500, weight: () => weight });
  m.cue({
    owner,
    patch: patch<string, Row>(500, () => ({ chars: 8 }), { writes: ['chars'] }),
    subjects: ['row'],
  });
  t.sync(100);
  expect(m.probe('row').chars).toBe(8);
  weight = 0.5;
  t.rebase();
  t.sync(1000);
  expect(t.now).toBe(100);
  expect(m.probe('row').chars).toBe(4);
});

it('releases drops between expired pause frames even with an older frame retained', () => {
  const t = transport({ history: { ms: 100 } }) as Transport;
  const old = mix<string, Row>(ROWS, { transport: t, name: 'old' });
  old.cue({
    patch: patch<string, Row>(500, () => ({ chars: 8 }), { writes: ['chars'] }),
    subjects: ['row'],
  });
  t.sync(0);
  const frame = t.seq;
  t.sync(50);
  t.rate = 0;
  t.drop(old);
  for (let at = 60; at < 2000; at += 10) {
    t.sync(at);
    t.drop(mix(ROWS, { transport: t }));
  }
  expect(t.dropped.length).toBeLessThan(40);
  expect(t.frames.first?.seq).toBe(frame);
  expect(t.project({ frame }).of(old).probe('row').chars).toBe(8);
});

it('keeps mixes whose drops can still replay during an expired pause', () => {
  const t = transport({ history: { ms: 100, tape } }) as Transport;
  t.sync(0);
  const frame = t.seq;
  t.sync(50);
  t.rate = 0;
  const m = mix(ROWS, { transport: t });
  t.sync(60);
  t.drop(m);
  for (let at = 70; at < 500; at += 10) t.sync(at);
  expect(t.dropped.map(({ mix }) => mix)).toContain(m);
  t.seek({ frame });
  t.sync(t.timestamp + 100);
  expect(t.has(m)).toBe(false);
});

it('rolls back a failed first sync including its history and waiting rate', () => {
  const t = transport({ history: { ms: 1000 } }) as Transport;
  let fail = true;
  mix<string, Row>(ROWS, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce');
      return false;
    },
  });
  t.rate = 2;
  expect(() => t.sync(100)).toThrow('reduce');
  expect(t.frames.length).toBe(0);
  fail = false;
  t.sync(90);
  expect(t.now).toBe(90);
  expect(t.horizon).toBe(90);
});

it('keeps the previous host mapping after a failed rebase', () => {
  const t = transport() as Transport;
  let fail = false;
  const m = mix<string, Row>(ROWS, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce');
      return false;
    },
  });
  t.sync(100);
  m.cue({ patch: type(100), name: 'waiting' });
  t.rebase();
  fail = true;
  expect(() => t.sync(1000)).toThrow('reduce');
  expect(t.time(90)).toBe(90);
});

it('anchors a startup rate at the first successful sync', () => {
  const t = transport();
  let fail = true;
  mix<string, Row>(ROWS, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce');
      return false;
    },
  });
  t.rate = 2;
  expect(() => t.sync(100)).toThrow('reduce');
  fail = false;
  t.sync(200);
  expect(t.now).toBe(200);
});

it('keeps the tape and prior frame intact when a grouped rebase has to retry', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  let fail = false;
  const m = mix<string, Row>(ROWS, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce');
      return false;
    },
  });
  t.sync(0);
  t.sync(100);
  m.call('resume', () => t.rebase());
  m.cue({ patch: type(100), name: 'waiting' });
  const seq = t.seq;
  const frame = t.frames.numbered(seq);
  const end = frame?.end;
  const depth = t.tape?.undoDepth();
  fail = true;
  expect(() => t.sync(1000)).toThrow('reduce');
  expect(t.seq).toBe(seq);
  expect(frame?.end).toBe(end);
  expect(t.pace).toBeNull();
  expect(t.tape?.undoDepth()).toBe(depth);
  fail = false;
  t.sync(1000);
  expect(t.now).toBe(100);
  expect(t.tape?.undoDepth()).toBe((depth ?? 0) + 1);
});

it('keeps a replayed paused frame when the second mix rejects the next frame', () => {
  const t = transport({ history: { ms: 1000, tape } }) as Transport;
  const a = mix<string, Row>(ROWS, { transport: t });
  let fail = false;
  const b = mix<string, Row>(ROWS, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce');
      return false;
    },
  });
  t.sync(0);
  t.rate = 0;
  t.sync(10);
  const frame = t.seq;
  t.sync(20);
  a.call('work for the next frame', () => {
    a.cue({ patch: type(100), name: 'first' });
    b.cue({ patch: type(100), name: 'second' });
    if (t.replaying) fail = true;
  });
  t.sync(30);
  t.seek({ frame });
  const base = t.timestamp;
  expect(() => t.sync(base + 30)).toThrow('reduce');
  expect(t.now).toBe(0);
  expect(t.timestamp).toBeCloseTo(base + 10);
  expect(t.seq).toBeGreaterThan(frame);
  fail = false;
  t.sync(base + 30);
  expect(t.now).toBe(0);
});

it('refuses to sync from a booking take before advancing the transport', () => {
  const { t, runs } = stage();
  t.sync(0);
  const taken: number[] = [];
  runs.book({
    clock: () => 100,
    ahead: 100,
    late: 0,
    take(item) {
      taken.push(item.timestamp);
      if (item.timestamp === 150) expect(() => t.sync(200)).toThrow(/book/);
    },
  });
  runs.announce('first', { at: 150 });
  runs.announce('second', { at: 160 });
  t.sync(100);
  expect(t.now).toBe(100);
  expect(taken).toEqual([150, 160]);
});

it.each([0, 100])('prunes the tape when a transport with %i ms of history starts paused', (ms) => {
  const { t, orbs } = stage({ ms, tape });
  t.rate = 0;
  t.sync(0);
  for (let k = 1; k <= 200; k++) {
    orbs.cue({ patch: fly(10), subjects: ['f'] });
    t.sync(k * 16);
  }
  expect((t as Transport).tape?.undoDepth()).toBeLessThan(75);
});

it('expires announcements and finished voices when parked history gets shorter', () => {
  const { t, runs } = stage({ ms: 1000, tape });
  t.sync(0);
  runs.announce('old', { score: 'old' });
  runs.cue({ patch: type(20), subjects: ['r'], loop: false });
  t.sync(100);
  t.sync(500);
  const gone = (runs as unknown as { gone: unknown[] }).gone;
  expect(gone).toHaveLength(1);
  expect(t.marks(0, 0).map((mark) => mark.name)).toContain('old');
  t.historyMs = 100;
  expect((runs as unknown as { gone: unknown[] }).gone).toHaveLength(0);
  t.historyMs = 1000;
  expect(t.marks(0, 0)).toEqual([]);
});

it('replays a same-time cue while the drive holds over a running recorded pace', () => {
  const { t, runs } = stage({ ms: 1000, tape });
  t.sync(100);
  const frame = t.seq;
  t.sync(100);
  runs.cue({ patch: type(100), name: 'again' });
  t.sync(120);
  runs.cue({ patch: type(100), name: 'later' });
  t.seek({ frame });
  t.rate = 0;
  expect((t as Transport).replaysAt).toBe(120);
  t.sync(120);
  expect(starts(t, 'again')).toHaveLength(1);
  t.sync(200);
  expect(starts(t, 'later')).toEqual([]);
  expect(t.now).toBe(100);
});
