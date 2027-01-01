import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum, vec } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { slew } from '../src/engine/mix/signals/follow.js';
import { reading } from '../src/engine/mix/signals/reading.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { setting } from '../src/testing.js';
import type { Easing, Mix, MixOptions } from '../src/types.js';
import { glide, motionOf, spring, tween } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';
import { memoryStore } from './store.js';

// What a host's callback may do to the mix that called it: throw, or read it. `test/hardening/
// callbacks.test.ts` finds these at random; each here is one it found, cut down.

interface Pose {
  a: number;
  b: number;
  p: number[];
}
interface Part {
  id: number;
}
const K = () => kit<Pose>({ a: sum(), b: mul(), p: vec(2, sum()) });
const parts = (n: number): Part[] => Array.from({ length: n }, (_, id) => ({ id }));
const past: MixOptions = { history: { ms: 3000, every: 100, tape } };
const line = (ms: number) => patch<Part, Pose>(ms, (u) => ({ a: 1 + u }), { writes: ['a'] });

/** A hook that runs `act` at its `nth` call once armed, and never inside itself. */
function hook(nth: number, act: () => void) {
  let n = 0;
  let inside = false;
  const h = {
    armed: false,
    ran: false,
    call(): void {
      if (!h.armed || inside || ++n !== nth) return;
      inside = true;
      h.ran = true;
      try {
        act();
      } finally {
        inside = false;
      }
    },
  };
  return h;
}

const boom = (): never => {
  throw new Error('boom');
};

/** Makes a call that its callback throws out of, then makes it again. */
function twice<R>(fn: () => R): R {
  expect(fn).toThrow('boom');
  return fn();
}

describe('a callback that throws', () => {
  it('leaves a sync for the next one to finish, at the same timestamp', () => {
    for (const first of [true, false]) {
      let throws = false;
      const m = mix<Part, Pose>(K(), {
        reduce: () => {
          if (throws) {
            throws = false;
            boom();
          }
          return false;
        },
      });
      const [s] = parts(1) as [Part];
      if (!first) m.sync(0);
      const h = m.cue({ patch: line(100), start: 0 });
      throws = true;
      twice(() => m.sync(100));
      expect(m.now).toBe(100);
      expect(h.state).toBe('done');
      expect(m.probe(s).a).toBe(0);
      expect(m.played).toBe(first ? 0 : 100);
    }
  });

  it('out of a span’s fit in a sync leaves its children to be moved by the next', () => {
    let throws = false;
    const m = mix<Part, Pose>(K());
    m.sync(0);
    const span = m.span({
      duration: 300,
      fit: (_span, _kids, plan) => {
        if (throws) {
          throws = false;
          boom();
        }
        return plan;
      },
    });
    const one = m.cue({ patch: line(100), owner: span });
    const two = m.cue({ patch: line(100), owner: span });
    throws = true;
    twice(() => m.sync(120));
    expect([one.state, two.state]).toEqual(['done', 'live']);
    m.sync(250);
    expect(two.state).toBe('done');
  });

  it('out of a new span’s fit leaves no span behind', () => {
    let throws = true;
    const m = mix<Part, Pose>(K());
    m.sync(0);
    twice(() =>
      m.span({
        duration: 300,
        fit: (_span, _kids, plan) => {
          if (throws) {
            throws = false;
            boom();
          }
          return plan;
        },
      }),
    );
    expect(m.voices()).toHaveLength(1);
    expect(m.marks(0, 1000).filter((k) => k.mark === 'start')).toHaveLength(1);
  });

  it('out of a `target` partway through linking a subject keeps none of its voices or records', () => {
    const m = mix<Part, Pose>(K());
    const [s] = parts(1) as [Part];
    m.cue({ patch: line(1000), target: () => true });
    m.cue({ patch: line(1000), target: boom });
    m.sync(10);
    expect(() => m.probe(s)).toThrow('boom');
    const mx = m as unknown as Mixer<Part, Pose>;
    // The first voice's record was gathered before the second threw; nothing holds it on.
    expect([...mx.linkHeld, ...mx.linkVoices].every((x) => x == null)).toBe(true);
  });

  it('out of a fit further up, in a cue into a span a span holds, leaves no voice behind', () => {
    let throws = false;
    let asked = 0;
    const m = mix<Part, Pose>(K());
    m.sync(0);
    const outer = m.span({
      duration: 1000,
      fit: (_span, _kids, plan) => {
        asked++;
        if (throws) {
          throws = false;
          boom();
        }
        return plan;
      },
    });
    const inner = m.span({ owner: outer });
    const one = m.cue({ patch: line(100), owner: inner });
    const after = m.cue({ patch: line(100), owner: outer });
    throws = true;
    const two = twice(() => m.cue({ patch: line(100), owner: inner }));
    expect(m.voices()).toEqual([outer, inner, one, after, two]);
    asked = 0;
    m.cue({ patch: line(100), owner: inner });
    // The fit the cue makes takes the trial's answer.
    expect(asked).toBe(1);
    m.sync(150);
    expect([one.state, two.state, after.state]).toEqual(['done', 'live', 'pending']);
    m.sync(350);
    expect(after.state).toBe('live');
  });

  it('out of a fit in a refused cue leaves a child to follow an anchor that moved', () => {
    for (const nested of [false, true]) {
      let throws = false;
      const m = mix<Part, Pose>(K());
      const lead = m.cue({ patch: line(400), name: 'lead', score: 's' });
      const outer = m.span({
        duration: 3000,
        order: 'together',
        fit: (_span, _kids, plan) => {
          if (throws) boom();
          return plan;
        },
      });
      const inner = nested ? m.span({ owner: outer }) : outer;
      const after = { name: 'lead', score: 's' };
      const v = m.cue({ patch: line(300), owner: outer, earliest: { after } });
      m.sync(0);
      m.sync(100);
      // Its 300 ms left take 150: the child starts at 250.
      lead.rate = 2;
      throws = true;
      expect(() => m.cue({ patch: line(500), owner: inner })).toThrow('boom');
      throws = false;
      m.sync(240);
      expect(v.state).toBe('pending');
      m.sync(260);
      expect(v.state).toBe('live');
      const start = m.marks(0, 1000).find((k) => k.voice === v.id && k.mark === 'start');
      expect(start?.timestamp).toBe(250);
    }
  });

  describe('in a cue of several voices leaves none of them behind', () => {
    /** All a refused cue could have left on the mix. */
    const left = (m: Mix<Part, Pose>) => {
      const x = m as unknown as Mixer<Part, Pose>;
      return {
        cued: x.cued.length,
        owners: x.owners?.length ?? 0,
        children: x.owners?.map((o) => o.holding?.children.length),
        ends: x.owners?.map((o) => o.fitting?.end),
        calls: x.transport.tape?.undoDepth(),
        playing: x.playing.size,
        due: x.due.first(),
      };
    };
    /** Throws the `nth` time it is called, and once only. */
    const failing = (nth: number) => {
      let n = 0;
      return () => {
        if (++n === nth) boom();
        return 10;
      };
    };

    it('for a `stagger` asked for a blend’s second member', () => {
      const m = mix<Part, Pose>(K(), past);
      m.sync(0);
      const before = left(m);
      const [s] = parts(1) as [Part];
      const stagger = failing(2);
      const members = [spring<Part, Pose, number>('a', { to: 1 }), line(100)];
      twice(() => {
        const spec = { subjects: [s], stagger };
        try {
          return m.blend(members, () => 0.5, spec);
        } catch (e) {
          expect(left(m)).toEqual(before);
          throw e;
        }
      });
      expect(left(m)).toMatchObject({ cued: 2, playing: 1 });
    });

    it('for a `stagger` asked for an arc’s later part', () => {
      const m = mix<Part, Pose>(K(), past);
      m.sync(0);
      const before = left(m);
      const [s] = parts(1) as [Part];
      const stagger = failing(3);
      const part = { patch: line(100), subjects: [s], stagger };
      twice(() => {
        try {
          return m.arc({ enter: part, active: part, exit: part });
        } catch (e) {
          expect(left(m)).toEqual(before);
          throw e;
        }
      });
      expect(left(m)).toMatchObject({ cued: 4, owners: 1 });
    });

    it('for `reduce`, whichever call of it throws in an arc', () => {
      const arc = {
        enter: { patch: line(100) },
        active: { patch: line(100) },
        hold: 50,
        blend: 20,
      };
      let fail = 0;
      let asked = 0;
      const m = mix<Part, Pose>(K(), {
        ...past,
        reduce: () => {
          if (++asked === fail) boom();
          return false;
        },
      });
      m.sync(0);
      asked = 0;
      m.arc(arc);
      const calls = asked;
      expect(calls).toBeGreaterThan(0);
      for (let nth = 1; nth <= calls; nth++) {
        const before = left(m);
        asked = 0;
        fail = nth;
        expect(() => m.arc(arc)).toThrow('boom');
        fail = 0;
        expect(left(m)).toEqual(before);
        expect(m.arc(arc).state).toBe('live');
      }
    });

    it('for a `velocity` read for each arc part that replaces', () => {
      const [a, b] = parts(2) as [Part, Part];
      for (const at of [1, 2]) {
        const m = mix<Part, Pose>(K(), past);
        let fail = 0;
        let seen = 0;
        const moving = (channel: 'a' | 'b') =>
          patch<Part, Pose>(1000, (u) => ({ [channel]: u * 100 }), {
            writes: [channel],
            velocity: () => {
              if (++seen === fail) boom();
              return { [channel]: 100 };
            },
          });
        const old = [
          m.cue({ patch: moving('a'), subjects: [a], tags: ['k'] }),
          m.cue({ patch: moving('b'), subjects: [b], tags: ['k'] }),
        ];
        for (const t of [0, 50]) {
          m.sync(t);
          m.probe(a);
          m.probe(b);
        }
        const before = left(m);
        const enter = [
          { patch: spring<Part, Pose, number>('a', { from: 0, to: 0 }), subjects: [a] },
          { patch: spring<Part, Pose, number>('b', { from: 0, to: 0 }), subjects: [b] },
        ].map((v) => ({ ...v, duration: 200, replaces: 'k' }));
        seen = 0;
        fail = at;
        twice(() => {
          try {
            const arc = m.arc({ enter });
            // The second try, whose springs carry on as fast as what they replaced.
            expect(old.map((v) => v.state)).toEqual(['done', 'done']);
            return arc;
          } catch (e) {
            expect(left(m)).toEqual(before);
            expect(old.map((v) => v.state)).toEqual(['live', 'live']);
            for (const { patch: p } of enter) expect(motionOf(p)?.loanFor(a)).toBeUndefined();
            throw e;
          }
        });
        expect(motionOf<Part>(enter[0]?.patch as never)?.loanFor(a)?.velocity).toEqual([100]);
        expect(motionOf<Part>(enter[1]?.patch as never)?.loanFor(b)?.velocity).toEqual([100]);
        // The tape cues them again, a voice at a time, as they were.
        m.sync(100);
        const pose = { ...m.probe(a) };
        m.seek(20);
        expect(old.map((v) => v.state)).toEqual(['live', 'live']);
        m.sync(150);
        m.seek(100);
        expect(m.probe(a).a).toBeCloseTo(pose.a, 9);
        expect(old.map((v) => v.state)).toEqual(['done', 'done']);
      }
    });

    it('for a fit that throws at two claims, and asks it of the whole blend', () => {
      let throws = true;
      const asked: number[] = [];
      const m = mix<Part, Pose>(K(), past);
      m.sync(0);
      const outer = m.span({ order: 'together' });
      const span = m.span({
        owner: outer,
        order: 'together',
        fit: (_span, kids, plan) => {
          asked.push(kids.length);
          if (kids.length === 2 && throws) {
            throws = false;
            boom();
          }
          return plan;
        },
      });
      m.sync(10);
      const before = left(m);
      asked.length = 0;
      twice(() => {
        try {
          return m.blend([line(100), line(300)], () => 0.5, { owner: span });
        } catch (e) {
          expect(left(m)).toEqual(before);
          throw e;
        }
      });
      // Once refused, and once for the trial its own fit then takes.
      expect(asked).toEqual([2, 2]);
      // Replay and projection ask for the same complete blend as the original cue.
      const mixer = m as unknown as Mixer<Part, Pose>;
      const layout = () => [mixer.cued.map((v) => [v.id, v.start, v.rate, v.state]), left(m).ends];
      m.sync(50);
      const then = layout();
      const [s] = parts(1) as [Part];
      const pose = m.probe(s).a;
      m.seek(0);
      asked.length = 0;
      expect(m.project(50).probe(s).a).toBe(pose);
      m.sync(100);
      expect(asked.length).toBeGreaterThan(0);
      expect(asked.every((n) => n === 2)).toBe(true);
      expect(m.now).toBe(50);
      expect(layout()).toEqual(then);
      expect(m.probe(s).a).toBe(pose);
    });
  });

  for (const [name, opts] of [
    ['with no history', {}],
    ['under history', past],
  ] as const) {
    /** A mix whose span child waits on the end of `late`, and a switch to have the span's fit throw. */
    const waiting = () => {
      const fit = { throws: false, asked: 0 };
      const m = mix<Part, Pose>(K(), opts);
      m.sync(0);
      const span = m.span({
        duration: 1000,
        fit: (_span, _kids, plan) => {
          fit.asked++;
          if (fit.throws) {
            fit.throws = false;
            boom();
          }
          return plan;
        },
      });
      const base = m.cue({ patch: line(100), name: 'base', score: 'z' });
      const kid = m.cue({
        patch: line(100),
        owner: span,
        earliest: { of: { name: 'late', score: 'z' }, mark: 'end' },
      });
      return { m, fit, span, base, kid };
    };
    const after = { start: { of: { name: 'base', score: 'z' }, mark: 'end' } } as const;

    it(`out of another span’s fit, in a cue its child waits on, leaves no voice behind, ${name}`, () => {
      const { m, fit, span, base, kid } = waiting();
      fit.throws = true;
      const late = twice(() => m.cue({ patch: line(50), name: 'late', score: 'z', anchor: after }));
      expect(m.voices()).toEqual([span, base, kid, late]);
      m.sync(149);
      expect(kid.state).toBe('pending');
      m.sync(200);
      expect([kid.state, kid.elapsed]).toEqual(['live', 50]);
    });

    it(`out of another span’s fit leaves a voice an arc’s part replaces playing, ${name}`, () => {
      const { m, fit } = waiting();
      const [s] = parts(1) as [Part];
      const old = m.cue({
        patch: spring<Part, Pose, number>('a', { from: 0, to: 4 }),
        subjects: [s],
        tags: ['go'],
      });
      m.sync(50);
      const seen = m.probe(s).a;
      const before = m.voices();
      const arc = () =>
        m.arc({
          name: 'late',
          score: 'z',
          anchor: { out: { of: { name: 'base', score: 'z' }, mark: 'end' } },
          enter: {
            patch: spring<Part, Pose, number>('a', { from: 0, to: 9 }),
            duration: 40,
            subjects: [s],
            replaces: 'go',
          },
          exit: { patch: line(50) },
          hold: 10,
        });
      fit.throws = true;
      expect(arc).toThrow('boom');
      expect(m.voices()).toEqual(before);
      expect([old.state, m.probe(s).a]).toEqual(['live', seen]);
      fit.asked = 0;
      arc();
      expect([old.state, fit.asked]).toEqual(['done', 1]);
    });

    it(`asks another span’s fit once in a cue its child waits on, ${name}`, () => {
      const { m, fit } = waiting();
      fit.asked = 0;
      m.cue({ patch: line(50), name: 'late', score: 'z', anchor: after });
      expect(fit.asked).toBe(1);
    });

    it(`out of another span’s fit in an arc leaves none of its parts, ${name}`, () => {
      const { m, fit } = waiting();
      const before = m.voices();
      const arc = () =>
        m.arc({
          name: 'late',
          score: 'z',
          anchor: after,
          enter: { patch: line(50) },
          exit: { patch: line(50) },
        });
      fit.throws = true;
      expect(arc).toThrow('boom');
      m.sync(10);
      expect(m.voices()).toEqual(before);
      fit.asked = 0;
      arc();
      expect(fit.asked).toBe(1);
    });

    it(`out of a span’s fit in a sync is asked again by the next, ${name}`, () => {
      const { m, fit, kid } = waiting();
      // With no anchor of its own, this cue leaves the span for the next sync to fit.
      m.cue({ patch: line(50), name: 'late', score: 'z' });
      fit.throws = true;
      twice(() => m.sync(10));
      m.sync(60);
      expect([kid.state, kid.elapsed]).toEqual(['live', 10]);
    });
  }

  it('out of `reduce` in a mute fades no voice and tapes nothing, and a mute asks it once', () => {
    let asked = 0;
    let throws = false;
    const m = mix<Part, Pose>(K(), {
      ...past,
      reduce: () => {
        asked++;
        if (throws) boom();
        return false;
      },
    });
    const voices = [m.cue({ patch: line(1000) }), m.cue({ patch: line(1000) })];
    m.sync(0);
    m.sync(100);
    const { tape } = m as unknown as Mixer<Part, Pose>;
    const depth = tape?.undoDepth();
    throws = true;
    expect(() => m.mute({ over: 100 })).toThrow('boom');
    expect(voices.map((h) => h.state)).toEqual(['live', 'live']);
    expect(tape?.undoDepth()).toBe(depth);
    throws = false;
    asked = 0;
    m.mute({ over: 100 });
    expect(asked).toBe(1);
    expect(voices.map((h) => h.state)).toEqual(['fading', 'fading']);
  });

  it('refuses a mix made on its own transport, and leaves the transport as it was', () => {
    const t = transport({ history: { ms: 1000, tape, store: memoryStore() } });
    const [p] = parts(1) as [Part];
    const keyOf = (d: Part) => String(d.id);
    let apart: Mix<Part, Pose> | undefined;
    const m = mix<Part, Pose>(K(), { transport: t, keyOf, name: 'm' });
    t.sync(0);
    m.cue({
      patch: patch<Part, Pose>(
        400,
        () => {
          apart ??= mix<Part, Pose>(K());
          mix<Part, Pose>(K(), { transport: t, keyOf, name: 'late' });
          return { a: 1 };
        },
        { writes: ['a'] },
      ),
    });
    t.sync(16);
    for (const read of [
      () => m.probe(p),
      () => m.project(16).probe(p),
      () => m.project(50).probe(p),
    ])
      expect(read).toThrow(/cannot make a mix on its transport inside a patch/);
    expect(apart).toBeDefined();
    expect((t as unknown as Mixer<Part, Pose>['transport']).members).toHaveLength(1);
    // The name the refused one asked for is still free.
    expect(t.has(mix<Part, Pose>(K(), { transport: t, keyOf, name: 'late' }))).toBe(true);
  });

  it('out of `reduce` in a cue leaves no voice behind', () => {
    let throws = false;
    const m = mix<Part, Pose>(K(), {
      reduce: () => {
        if (throws) {
          throws = false;
          boom();
        }
        return false;
      },
    });
    m.sync(0);
    m.cue({ patch: line(100), name: 'lead' });
    throws = true;
    twice(() => m.cue({ patch: line(100), anchor: { start: { after: 'lead' } } }));
    expect(m.voices()).toHaveLength(2);
    throws = true;
    twice(() =>
      m.blend([line(100), line(100)], () => 0.5, { anchor: { start: { after: 'lead' } } }),
    );
    expect(m.voices()).toHaveLength(4);
    throws = true;
    twice(() => m.arc({ enter: { patch: line(100) }, exit: { patch: line(100) }, hold: 50 }));
    expect(m.voices()).toHaveLength(7);
  });

  it('partway through finding where `from: current` leaves from keeps no part of it', () => {
    const poses = [0, 1, 2].map((nth) => {
      const h = hook(nth, boom);
      h.armed = true;
      const m = mix<Part, Pose>(K());
      const [s] = parts(1) as [Part];
      const stops = [
        { at: 0, delta: { a: 1 } },
        { at: 1, delta: { a: 2 } },
      ];
      m.cue({ patch: keys(100, stops), from: 'current', subjects: [s], freeze: 'before' });
      m.cue({ patch: keys(600, stops), from: 'current', weight: 0.25 });
      m.cue({
        patch: patch(200, () => ({ a: 3 }), { writes: ['a'] }),
        weight: () => {
          h.call();
          return 1;
        },
      });
      m.sync(0);
      if (nth > 0) expect(() => m.probe(s)).toThrow('boom');
      return m.probe(s).a;
    });
    expect(poses[1]).toBe(poses[0]);
    expect(poses[2]).toBe(poses[0]);
  });

  it('in an easing leaves another subject’s vector keys as they were read', () => {
    for (const lanes of [true, false]) {
      // Of its two channels' easings, the second: the array for `p` has been written by then.
      const h = hook(2, boom);
      const m = mix<Part, Pose>(K(), { lanes });
      const [s, other] = parts(2) as [Part, Part];
      m.cue({
        patch: keys<Part, Pose>(
          100,
          [
            { at: 0, delta: { p: [0, 0], a: 0 } },
            { at: 1, delta: { p: [4, 4], a: 1 } },
          ],
          {
            ease: (u) => {
              h.call();
              return u;
            },
          },
        ),
        stagger: (q) => q.id * 20,
        // Keeps it off lanes, where each subject is read on its own.
        remap: {},
      });
      m.sync(50);
      const seen = [...m.probe(s).p];
      h.armed = true;
      expect(() => m.probe(other)).toThrow('boom');
      expect([...m.probe(s).p]).toEqual(seen);
    }
  });

  it('in a tween’s easing as the lanes are laid out again leaves every voice on them', () => {
    const h = hook(1, boom);
    const m = mix<Part, Pose>(K(), { lanes: true });
    const all = parts(7);
    const ease: Easing = (u) => {
      h.call();
      return u ** 1.5;
    };
    m.sync(0);
    m.cue({
      patch: tween('a', { from: 2, to: 1, ms: 200, ease }),
      subjects: [all[0] as Part],
      freeze: 'before',
    });
    for (const t of [33, 66]) {
      m.sync(t);
      m.probe(all[0] as Part);
    }
    m.cue({ patch: tween('a', { from: 1, to: 2, ms: 200, ease }), target: (s) => s.id % 2 === 1 });
    m.sync(82);
    m.probe(all[5] as Part);
    // It writes a channel not laned yet, so the lanes are laid out again at the next read.
    m.cue({
      patch: keys<Part, Pose>(100, [
        { at: 0, delta: { a: 1, p: [0, 0] } },
        { at: 1, delta: { a: 2, p: [1, 1] } },
      ]),
      subjects: [6, 4, 5].map((i) => all[i] as Part),
      stagger: (s) => (s.id % 4) * 20,
    });
    m.sync(98);
    h.armed = true;
    const read = () => m.pull(all, { a: new Float64Array(7), p: new Float64Array(14) });
    twice(read);
    // What its one voice gives it, at 98 of 200 ms.
    expect(m.probe(all[0] as Part).a).toBeCloseTo(2 - (98 / 200) ** 1.5);
  });

  it('in a sync that makes the tape’s calls again leaves the clock for the next to finish', () => {
    let throws = -1;
    const m = mix<Part, Pose>(K(), {
      ...past,
      reduce: () => {
        if (throws === 0) {
          throws--;
          boom();
        }
        if (throws > 0) throws--;
        return false;
      },
    });
    for (const t of [0, 50, 100]) m.sync(t);
    m.cue({ patch: line(1000) });
    m.sync(150);
    m.seek(60);
    // One move for the frame the cue was made in, and one for the sync's own.
    throws = 1;
    twice(() => m.sync(400));
    expect(m.now).toBe(310);
  });
});

describe('a callback inside a read', () => {
  for (const asked of ['patch', 'stagger', 'reduce'] as const)
    it(`out of its \`${asked}\` cannot listen for a seek or a wake, and leaves no listener`, () => {
      const t = transport(past);
      const heard: string[] = [];
      const refused: unknown[] = [];
      let armed = false;
      const subscribe = () => {
        if (!armed) return;
        for (const on of [m, t])
          for (const add of ['onSeek', 'onWake'] as const)
            try {
              on[add](() => heard.push(add));
            } catch (e) {
              refused.push(String(e));
            }
      };
      const m = mix<Part, Pose>(K(), {
        transport: t,
        reduce: () => {
          if (asked === 'reduce') subscribe();
          return false;
        },
      });
      const [p] = parts(1) as [Part];
      t.sync(0);
      m.cue({
        patch: patch<Part, Pose>(
          400,
          () => {
            if (asked === 'patch') subscribe();
            return { a: 1 };
          },
          { writes: ['a'] },
        ),
        stagger: () => {
          if (asked === 'stagger') subscribe();
          return 0;
        },
      });
      armed = true;
      t.sync(16);
      m.probe(p);
      armed = false;
      expect(refused.length).toBeGreaterThanOrEqual(4);
      expect(new Set(refused).size).toBe(2);
      m.touch(p);
      t.seek(0);
      expect(heard).toEqual([]);
    });
});

it('reads the predecessor from a retarget’s own duration callback', () => {
  const subject = {};
  let measuring = false;
  let measured: number[] = [];
  const p = tween<object, { x: number }>('x', {
    from: 0,
    to: 100,
    ease: 'linear',
    ms: () => {
      if (measuring) measured = [90, 100, 110].map((at) => p.read(subject, at)?.value as number);
      return 1000;
    },
  });
  const m = mix<object, { x: number }>(kit({ x: sum() }));
  m.sync(0);
  m.cue({ patch: p });
  m.probe(subject);
  measuring = true;
  p.to(subject, 200, 100);
  p.to(subject, 300, 105);
  expect(p.read(subject, 100)?.value).toBeCloseTo(10);
  expect(measured).toEqual([9, 10, 11]);
  m.sync(100);
  expect(m.probe(subject).x).toBeCloseTo(10);
  expect(measured).toEqual([9, 10, 11]);
});

it.each([false, true])(
  'releases a retarget again after a nested sample commits its predecessor (older: %s)',
  (older) => {
    const subject = {};
    let armed = false;
    let duration = 1000;
    const sample = (elapsed: number) => p.at(0, subject, setting({ elapsed })).x;
    const p = tween<object, { x: number }>('x', {
      from: 0,
      to: 100,
      ease: 'linear',
      ms: () => {
        const captured = duration;
        if (armed) {
          armed = false;
          p.set(subject, 50, 100);
          expect(sample(150)).toBeCloseTo(52.5);
          duration = 500;
        }
        return captured;
      },
    });
    const horizon = reading.horizon;
    if (older) reading.horizon = Number.NEGATIVE_INFINITY;
    try {
      sample(0);
      if (older) {
        p.to(subject, 150, 300);
        sample(300);
      }
      p.to(subject, 200, 200);
      armed = true;
      expect(sample(200)).toBeCloseTo(55);
      expect(sample(250)).toBeCloseTo(69.5);
    } finally {
      reading.horizon = horizon;
    }
  },
);

describe('an easing asked by a motion patch’s own read', () => {
  it.each(['cue', 'seek', 'rate', 'to'])('may not change a mix that plays it: %s', (call) => {
    for (const mixes of [1, 2]) {
      const [s] = parts(1) as [Part];
      let act: (() => void) | undefined;
      const p = tween<Part, Pose>('a', {
        from: 0,
        to: 100,
        ms: 100,
        ease: (u) => {
          const now = act;
          act = undefined;
          now?.();
          return u;
        },
      });
      const all = Array.from({ length: mixes }, () => mix<Part, Pose>(K(), past));
      for (const m of all) {
        m.sync(0);
        m.cue({ patch: p });
        m.sync(10);
        m.probe(s);
      }
      for (const m of all) {
        const change = {
          cue: () => void m.cue({ patch: line(100) }),
          seek: () => void m.seek(0),
          rate: () => {
            m.rate = 2;
          },
          to: () => p.to(s, 5),
        }[call] as () => void;
        act = change;
        expect(() => p.read(s, 33)).toThrow('inside a patch, easing or signal');
        // Reading one is as free as in any other read.
        act = () => void m.probe(s);
        expect(p.read(s, 44)).toBeDefined();
        change();
        m.sync(20);
        m.probe(s);
      }
    }
  });
});

describe('a callback that reads the mix', () => {
  /** What `frames` reads with the read made and without, on both paths. */
  function same(run: (lanes: boolean, reads: boolean) => unknown): void {
    for (const lanes of [true, false]) expect(run(lanes, true)).toEqual(run(lanes, false));
  }

  it('inside a cue does not decide where `from: current` leaves from', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [s] = parts(1) as [Part];
      const h = hook(1, () => m.probe(s));
      const v = m.cue({ patch: patch(0, () => ({ a: 4 }), { writes: ['a'] }) });
      const stops = [
        { at: 0, delta: { a: 0 } },
        { at: 1, delta: { a: 0 } },
      ];
      m.cue({ patch: keys(100, stops), from: 'current', subjects: [{ id: 9 }] });
      m.sync(0);
      m.probe(s);
      v.weight = 0.5;
      h.armed = reads;
      m.cue({
        patch: patch(0, () => ({ b: 1 }), { writes: ['b'] }),
        subjects: [s],
        stagger: () => {
          h.call();
          return 0;
        },
      });
      m.cue({ patch: keys(100, stops), from: 'current' });
      m.sync(50);
      expect(h.ran).toBe(reads);
      return m.probe(s).a;
    });
  });

  for (const how of ['probe', 'pull'] as const)
    it(`by \`${how}\` is where \`from: current\` leaves a subject the host never reads itself`, () => {
      for (const lanes of [true, false]) {
        const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
        const [lead, camera] = parts(2) as [Part, Part];
        const into = { a: new Float64Array(1) };
        const follow = () => {
          if (how === 'probe') return m.probe(lead).a;
          m.pull([lead], into);
          return into.a[0] as number;
        };
        const to = (from: number, end: number) =>
          keys<Part, Pose>(300, [
            { at: 0, delta: { a: from } },
            { at: 1, delta: { a: end } },
          ]);
        const v = m.cue({ patch: to(0, 100), subjects: [lead] });
        m.cue({ patch: patch(0, () => ({ b: follow() }), { writes: ['b'] }), subjects: [camera] });
        for (const t of [0, 100, 140]) {
          m.sync(t);
          m.probe(camera);
        }
        v.fade({ over: 0 });
        m.cue({ patch: to(0, 20), from: 'current', subjects: [lead] });
        m.sync(160);
        // It was at 46.7, moving up.
        expect(m.probe(camera).b).toBeGreaterThan(45);
      }
    });

  for (const how of ['probe', 'pull', 'project'] as const)
    it(`by \`${how}\`, of a second subject while a first one’s start is worked out, starts it where a host’s read does`, () => {
      const seen: number[] = [];
      same((lanes, reads) => {
        const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { ...past, lanes });
        const [first, second] = parts(2) as [Part, Part];
        const into = { a: new Float64Array(1) };
        const h = hook(1, () => {
          if (how === 'probe') seen.push(m.probe(second).a);
          else if (how === 'project') seen.push(m.project(m.now).probe(second).a);
          else {
            m.pull([second], into);
            seen.push(into.a[0] as number);
          }
        });
        const stops = [
          { at: 0, delta: { a: 9 } },
          { at: 1, delta: { a: 0 } },
        ];
        // Neither subject was read before, so each leaves from what the other voice gives it now.
        m.cue({ patch: keys(100, stops), from: 'current' });
        m.cue({
          patch: patch(0, () => ({ a: 4 }), { writes: ['a'] }),
          weight: (s) => {
            if (s === first) h.call();
            return 1;
          },
        });
        m.sync(0);
        h.armed = reads;
        const out = [m.probe(first).a, m.probe(second).a];
        m.sync(50);
        out.push(m.probe(first).a, m.probe(second).a);
        expect(h.ran).toBe(reads);
        expect(out).toEqual([8, 8, 6, 6]);
        return out;
      });
      // The callback is told the pose the host reads, too.
      expect(seen).toEqual([8, 8]);
    });

  it('and throws there leaves nothing of where `from: current` leaves from', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [s] = parts(1) as [Part];
      const h = hook(1, boom);
      m.cue({ patch: patch(1000, (u) => ({ a: 100 * u }), { writes: ['a'] }) });
      m.sync(0);
      m.cue({
        patch: keys<Part, Pose>(
          400,
          [
            { at: 0, delta: { a: 0 } },
            { at: 1, delta: { a: 0 } },
          ],
          {
            ease: (u) => {
              h.call();
              return u;
            },
          },
        ),
        from: 'current',
        remap: {},
      });
      m.sync(20);
      m.cue({
        patch: patch(0, () => ({ b: 1 }), { writes: ['b'] }),
        subjects: [s],
        stagger: () => {
          h.armed = reads;
          if (reads) expect(() => m.probe(s)).toThrow('boom');
          h.armed = false;
          return 0;
        },
      });
      return [50, 100, 200].map((t) => {
        m.sync(t);
        return m.probe(s).a;
      });
    });
  });

  it('inside a retarget’s landing does not land it twice', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [s, other] = parts(2) as [Part, Part];
      const h = hook(1, () => m.probe(s));
      const ease: Easing = (u) => {
        h.call();
        return u * u;
      };
      const v = m.cue({
        patch: tween('a', { from: 0, to: 10, ms: 200, ease }),
        stagger: (q) => q.id * 7,
      });
      const out: number[] = [];
      for (const t of [0, 100, 150, 190]) {
        if (t === 150) v.to(s, -5);
        m.sync(t);
        m.probe(other);
        h.armed = reads && t === 150;
        out.push(m.probe(s).a);
      }
      expect(h.ran).toBe(reads);
      return out;
    });
  });

  it('inside a projection reads the present, not the projection’s time', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { ...past, lanes });
      const [s] = parts(1) as [Part];
      const h = hook(1, () => m.probe(s));
      const v = m.cue({ patch: tween('b', { from: 0, to: 1, ms: 100 }) });
      m.cue({
        patch: patch(
          0,
          () => {
            h.call();
            return { a: 1 };
          },
          { writes: ['a'] },
        ),
      });
      for (const t of [0, 50, 100, 150]) {
        m.sync(t);
        m.probe(s);
      }
      v.to(s, 5);
      m.sync(200);
      h.armed = reads;
      m.project(120).probe(s);
      h.armed = false;
      const out = [m.probe(s).b];
      m.sync(260);
      out.push(m.probe(s).b);
      expect(h.ran).toBe(reads);
      return out;
    });
  });

  it('inside a span’s fit, partway through a sync, keeps nothing of what it saw', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [s] = parts(1) as [Part];
      const h = hook(1, () => m.probe(s));
      const span = m.span({
        duration: 800,
        fit: (_span, _kids, plan) => {
          h.call();
          return plan;
        },
      });
      m.cue({ patch: line(200), owner: span, subjects: [{ id: 9 }] });
      m.cue({ patch: line(500), owner: span, freeze: 'both' });
      h.armed = reads;
      // The first child ends, and its fit runs before the sync has started the second.
      m.sync(1000);
      expect(h.ran).toBe(reads);
      return m.probe(s).a;
    });
  });

  it('inside a finder does not take a subject it has yet to find for one at rest', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [s] = parts(1) as [Part];
      const at = m.place(s);
      const h = hook(1, () => m.probe(s));
      const v = m.cue({
        patch: line(0),
        weight: () => 1,
        within: {
          find: (out) => {
            h.call();
            out[0] = at;
            return 1;
          },
        },
      });
      m.sync(0);
      m.probe(s);
      v.fade({ at: 'rest' });
      h.armed = reads;
      const out: unknown[] = [];
      for (const t of [16, 32, 48]) {
        m.sync(t);
        out.push(m.probe(s).a, v.state);
      }
      expect(h.ran).toBe(reads);
      return out;
    });
  });

  it('of a subject at rest, from its own patch, counts it at rest once', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const [still, moving] = parts(2) as [Part, Part];
      const h = hook(1, () => m.probe(still));
      const v = m.cue({
        patch: patch(
          0,
          (_u, s) => {
            if (s === still) h.call();
            return { a: s.id };
          },
          { writes: ['a'] },
        ),
      });
      m.sync(0);
      for (const s of [still, moving]) m.probe(s);
      v.fade({ at: 'rest' });
      h.armed = reads;
      m.sync(16);
      for (const s of [still, moving]) m.probe(s);
      m.sync(32);
      expect(h.ran).toBe(reads);
      return [v.state, m.probe(moving).a];
    });
  });

  it('off the lanes does not fill them again under the read outside it', () => {
    same((lanes, reads) => {
      const m: Mix<Part, Pose> = mix<Part, Pose>(K(), { lanes });
      const all = parts(4);
      const h = hook(1, () => {
        m.probe(all[1] as Part);
        m.probe(all[2] as Part);
      });
      m.cue({
        loop: true,
        // A remap keeps it off lanes, so it runs after the fill.
        remap: { curve: (u) => u },
        patch: keys<Part, Pose>(
          100,
          [
            { at: 0, delta: { b: 1 } },
            { at: 1, delta: { b: 2 } },
          ],
          {
            ease: (u) => {
              h.call();
              return u * u;
            },
          },
        ),
      });
      m.cue({
        patch: spring('a', { from: (s) => 2 + s.id, to: 1 }),
        target: (s) => s.id % 2 === 0,
        start: 50,
      });
      const out: number[] = [];
      for (const t of [0, 20, 64, 80]) {
        if (t === 64)
          // Its first read keeps state, which takes it off its lane and has the lanes fill again.
          m.cue({
            patch: glide('b', { from: 1, velocity: 1 }),
            weight: slew(() => 0.25, { riseMs: 300, from: 0 }),
          });
        m.sync(t);
        h.armed = reads && t === 64;
        for (const i of [2, 0, 3, 1]) out.push(m.probe(all[i] as Part).a);
      }
      expect(h.ran).toBe(reads);
      return out;
    });
  });
  /** A mix with one voice, whose callback `where` runs what it is next armed with, once. */
  function meeting(where: Asked, delay: () => number, laned = where !== 'state') {
    let states = 0;
    let act: (() => void) | undefined;
    const call = (which: Asked) => {
      if (which !== where || act === undefined) return;
      const once = act;
      act = undefined;
      once();
    };
    const m = mix<Part, Pose>(K(), {
      history: { ms: 3000, every: 100, tape, store: memoryStore() },
      keyOf: (q) => {
        call('keyOf');
        return q.id;
      },
    });
    m.sync(0);
    // On a lane, whose fill meets a subject a read outside it is still linking. State takes it off.
    const base = tween<Part, Pose, number>('a', { from: 0, to: 1, ms: 100 });
    m.cue({
      patch: laned
        ? base
        : {
            ...base,
            state: () => {
              states++;
              call('state');
              return {};
            },
            pack: (st) => st,
            unpack: (st) => st,
          },
      loop: true,
      target: () => {
        call('target');
        return true;
      },
      stagger: () => {
        const d = delay();
        call('stagger');
        return d;
      },
    });
    const mixer = m as unknown as Mixer<Part, Pose>;
    const voice = mixer.cued[0] as Voice<Part, Pose>;
    // With no lanes, a probe of a subject still being linked gets its chain as it stands and meets nothing.
    const read = (s: Part) =>
      where === 'state' || mixer.lanes === null ? mixer.held(voice, s, -1) : m.probe(s);
    const arm = (fn: () => void) => {
      act = fn;
    };
    return { m, voice, read, arm, states: () => states };
  }
  type Asked = 'target' | 'stagger' | 'state' | 'keyOf';

  for (const asked of ['target', 'stagger', 'state', 'keyOf'] as const) {
    it(`of a subject inside its own \`${asked}\` meets it once`, () => {
      const [first, s] = parts(2) as [Part, Part];
      // The answers a read outside and the one inside it are given differ, so which stood shows.
      let next = 100;
      const { m, voice, read, arm, states } = meeting(asked, () => (next -= 10));
      m.sync(10);
      m.probe(first);
      const made = states();
      let inner: unknown;
      arm(() => {
        read(s);
        inner = voice.subjects.get(s);
      });
      m.probe(s);
      expect(inner).toBeDefined();
      expect(voice.subjects.get(s)).toBe(inner);
      // Counted twice, a fade at rest waited for one subject more than there is.
      expect(voice.seen).toBe(2);
      // Both reads were in `state` by then; from any other callback only one is.
      expect(states() - made).toBe(asked === 'state' ? 2 : 0);
      const delay = voice.subjects.get(s)?.delay;
      expect(voice.staggers?.size).toBe(2);
      m.sync(20);
      m.seek(5);
      m.sync(30);
      m.probe(s);
      expect(voice.subjects.get(s)?.delay).toBe(delay);
    });

    it(`and throws out of its \`${asked}\` leaves the meeting a replay owes to the next read`, () => {
      const [s] = parts(1) as [Part];
      let setting = 100;
      const { m, voice, arm } = meeting(asked, () => setting, false);
      m.sync(10);
      m.probe(s);
      m.sync(20);
      m.seek(5);
      setting = 200;
      m.sync(30);
      // A replay with an answer kept never asks `stagger`, nor for a key it has.
      if (asked !== 'stagger' && asked !== 'keyOf') {
        arm(boom);
        twice(() => m.probe(s));
      } else m.probe(s);
      expect(voice.subjects.get(s)?.delay).toBe(100);
      expect(voice.seen).toBe(1);
      expect(voice.staggers?.size).toBe(1);
    });
  }

  it('of a rejected subject inside its `keyOf` keeps the record that read made', () => {
    const [first, s] = parts(2) as [Part, Part];
    let act: (() => void) | undefined;
    const m = mix<Part, Pose>(K(), {
      history: { ms: 3000, store: memoryStore() },
      keyOf: (q) => {
        const once = act;
        act = undefined;
        once?.();
        return q.id;
      },
    });
    m.sync(0);
    m.cue({
      patch: tween('a', { from: 0, to: 1, ms: 100 }),
      loop: true,
      target: (q) => q === first,
    });
    const mixer = m as unknown as Mixer<Part, Pose>;
    const voice = mixer.cued[0] as Voice<Part, Pose>;
    m.probe(first);
    let inner: unknown;
    act = () => {
      // With no lanes, only `held` meets a subject still being linked, as in `meeting`.
      if (mixer.lanes === null) mixer.held(voice, s, -1);
      else m.probe(s);
      inner = voice.subjects.get(s);
    };
    m.probe(s);
    expect(inner).toBeDefined();
    expect(voice.subjects.get(s)).toBe(inner);
  });
});

it('a follower under an owner standing still at its cue keeps its state through `touch`', () => {
  const m = mix<Part, Pose>(K());
  const [s] = parts(1) as [Part];
  m.sync(0);
  const owner = m.owns({ rate: 0 });
  m.sync(100);
  const v = m.cue({
    patch: patch(0, () => ({ a: 1 }), { writes: ['a'] }),
    weight: slew(() => 1, { riseMs: 100, from: 0 }),
    owner,
  });
  for (const t of [116, 216, 316]) {
    m.sync(t);
    m.probe(s);
  }
  expect(v.weightOf(s)).toBe(1);
  m.touch();
  m.sync(332);
  m.probe(s);
  expect(v.weightOf(s)).toBe(1);
});

// Found by the same programs, in code of history's and the records': each fails today. One that
// starts to pass is fixed: make it an `it`, and take what `fuzz/callbacks.ts` does to avoid it out.
it('a cue the tape makes again is not lost where its callback throws', () => {
  let throws = false;
  const m = mix<Part, Pose>(K(), past);
  m.sync(0);
  const span = m.span({
    duration: 2000,
    fit: (_span, _kids, plan) => {
      if (throws) {
        throws = false;
        boom();
      }
      return plan;
    },
  });
  m.sync(100);
  const v = m.cue({ patch: line(300), owner: span });
  m.sync(200);
  m.seek(50);
  throws = true;
  expect(() => m.sync(250)).toThrow('boom');
  m.sync(270);
  expect(v.state).toBe('live');
});

for (const retryAt of [50, 70]) {
  for (const [history, nested] of [
    [false, false],
    [true, false],
    [true, true],
  ] as const) {
    it(`retries a retiring child's fit at ${retryAt}, history ${history}, nested ${nested}`, () => {
      const run = (throws: boolean) => {
        const m = mix<Part, Pose>(K(), history ? past : undefined);
        let armed = false;
        let accepted = 0;
        m.sync(0);
        const outer = nested ? m.span({ order: 'together' }) : undefined;
        const span = m.span({
          owner: outer,
          order: 'together',
          fit: (_span, _kids, plan) => {
            if (armed) {
              if (throws) {
                throws = false;
                boom();
              }
              accepted++;
              return { ...plan, rate: plan.rate.map(() => 2) };
            }
            return plan;
          },
        });
        m.cue({ patch: line(40), owner: span });
        const survivor = m.cue({ patch: line(200), owner: span });
        m.sync(10);
        armed = true;
        if (throws) expect(() => m.sync(50)).toThrow('boom');
        else m.sync(50);
        m.sync(retryAt);
        return { accepted, rate: survivor.rate, elapsed: survivor.elapsed };
      };
      const expected = run(false);
      expect(expected.accepted).toBeGreaterThan(0);
      expect(run(true)).toEqual(expected);
    });
  }
}

it.each(['read', 'sample'] as const)('limits a nested %s to the release predecessor', (how) => {
  const subject = {};
  const sample = (elapsed: number) => p.at(0, subject, setting({ elapsed })).x;
  let armed = false;
  const p = tween<object, { x: number }>('x', {
    from: 0,
    to: 100,
    ease: 'linear',
    ms: () => {
      if (armed) {
        armed = false;
        const nested = how === 'read' ? p.read(subject, 300)?.value : sample(300);
        expect(nested).toBeCloseTo(30);
      }
      return 1000;
    },
  });
  const horizon = reading.horizon;
  reading.horizon = Number.NEGATIVE_INFINITY;
  try {
    sample(0);
    p.set(subject, 200, 200);
    sample(200);
    p.set(subject, 80, 80);
    p.set(subject, 900, 300);
    armed = true;
    expect(p.read(subject, 300)?.value).toBe(900);
  } finally {
    reading.horizon = horizon;
  }
});

it.each(['read', 'sample'] as const)(
  'keeps a later queued change out of a %s from a rebuilding easing',
  (how) => {
    const subject = {};
    const sample = (elapsed: number) => p.at(0, subject, setting({ elapsed })).x;
    let armed = false;
    const p = tween<object, { x: number }>('x', {
      from: 0,
      to: 0,
      ms: 1000,
      ease: (u) => {
        if (armed && u > 0.105) {
          armed = false;
          const nested = how === 'read' ? p.read(subject, 300)?.value : sample(300);
          expect(nested).toBeCloseTo(40);
        }
        return u;
      },
    });
    const horizon = reading.horizon;
    reading.horizon = Number.NEGATIVE_INFINITY;
    try {
      sample(0);
      p.to(subject, 100, 210);
      sample(210);
      p.set(subject, 50, 100);
      p.set(subject, 900, 300);
      armed = true;
      expect(p.read(subject, 300)?.value).toBe(900);
    } finally {
      reading.horizon = horizon;
    }
  },
);

it('ignores an owner-only mute duration on an ordinary voice at rest', () => {
  let fail = false;
  const m = mix<Part, Pose>(K(), {
    reduce: () => {
      if (fail) boom();
      return false;
    },
  });
  const voice = m.cue({ patch: line(1000) });
  m.sync(0);
  fail = true;
  m.mute({ at: 'rest', over: 100 });
  expect(voice.state).toBe('fading');
});

it('mutes a zero-duration voice without resolving a retired voice’s fade', () => {
  let fail = false;
  const m = mix<Part, Pose>(K(), {
    reduce: () => {
      if (fail) boom();
      return false;
    },
  });
  const retired = m.cue({ patch: line(1000), fade: { out: 100 } });
  const live = m.cue({ patch: line(1000) });
  m.sync(0);
  retired.fade({ over: 0 });
  fail = true;
  m.mute();
  expect(live.state).toBe('done');
});

it.each(['mute', 'handle'])(
  'resolves end-mark fades before retiring an owner through %s',
  (how) => {
    let fail = false;
    const m = mix<Part, Pose>(K(), {
      ...past,
      reduce: () => {
        if (fail) boom();
        return false;
      },
    });
    const owner = m.owns({});
    const child = m.cue({ patch: line(1000), owner, fade: { out: 100 } });
    m.sync(0);
    m.sync(100);
    const { tape } = m as unknown as Mixer<Part, Pose>;
    const depth = tape?.undoDepth();
    const silence = () => (how === 'mute' ? m.mute({ over: 0 }) : owner.fade({ over: 0 }));
    fail = true;
    expect(silence).toThrow('boom');
    expect([owner.state, child.state]).toEqual(['live', 'live']);
    expect(tape?.undoDepth()).toBe(depth);
    fail = false;
    silence();
    expect([owner.state, child.state]).toEqual(['done', 'done']);
  },
);

it('retries a retirement fit inside the same grid cell', () => {
  const m = mix<Part, Pose>(K(), { grid: 20 });
  let stage = 'initial';
  m.sync(0);
  const span = m.span({
    order: 'together',
    fit: (_span, _kids, plan) => {
      if (stage === 'initial') return plan;
      if (stage === 'throw') {
        stage = 'retry';
        boom();
      }
      return { ...plan, rate: plan.rate.map(() => 2) };
    },
  });
  m.cue({ patch: line(40), owner: span });
  const survivor = m.cue({ patch: line(200), owner: span });
  m.sync(20);
  stage = 'throw';
  expect(() => m.sync(60)).toThrow('boom');
  m.sync(70);
  expect(survivor.rate).toBe(2);
});
