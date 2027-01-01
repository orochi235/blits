import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { objectPage } from '../src/engine/history/page-records.js';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { Answers } from '../src/gpu/answers.js';
import { mixerOf } from '../src/gpu/engine.js';
import { kit, mix, patch, sum } from '../src/index.js';
import { spring } from '../src/values/motion/motion.js';
import { memoryStore } from './store.js';

// What a voice holds for a subject under a store, when the host's `keyOf` fails.

interface P {
  x: number;
}
interface Dot {
  id?: string;
}

describe('a subject met under a store', () => {
  it('records nothing for a rejected subject whose key lookup throws, so a retry asks again', () => {
    let asked = 0;
    let reaches = false;
    const m = mix<Dot, P>(kit<P>({ x: sum() }), {
      history: { ms: 1000, store: memoryStore() },
      keyOf: (d) => {
        if (d.id === undefined) throw new Error('not registered yet');
        return d.id;
      },
    });
    m.cue({
      patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }),
      target: () => {
        asked++;
        return reaches;
      },
    });
    m.sync(0);
    const dot: Dot = {};
    expect(() => m.probe(dot)).toThrow(/not registered/);
    dot.id = 'a';
    reaches = true;
    expect(m.probe(dot).x).toBe(1);
    expect(asked).toBe(2);
  });

  for (const [how, forget] of [
    [
      'throws',
      () => {
        throw new Error('not registered');
      },
    ],
    ['answers otherwise', () => 'b'],
  ] as const)
    for (const leave of ['drop', 'fade'] as const)
      it(`leaves by a ${leave} under the key it was met under, where keyOf ${how} by then`, () => {
        let keyOf = (d: Dot): string => d.id as string;
        const m = mix<Dot, P>(kit<P>({ x: sum() }), {
          history: { ms: 1000, every: 0, store: memoryStore(), tape: createHistory },
          keyOf: (d) => keyOf(d),
        });
        m.sync(0);
        const h = m.cue({
          patch: spring<Dot, P, number>('x', { from: 0, to: 10 }),
          stagger: () => 500,
        });
        const voice = (mixerOf(m) as unknown as { cued: Voice<Dot, P>[] }).cued[0] as Voice<Dot, P>;
        const dot: Dot = { id: 'a' };
        m.sync(10);
        m.probe(dot);
        expect([...(voice.keyed ?? [])]).toEqual(['a']);
        m.sync(20);
        keyOf = forget;
        if (leave === 'drop') m.drop(dot);
        else h.fade({ subject: dot, over: 0 });
        m.sync(30);
        m.probe(dot);
        if (leave === 'drop') m.drop(dot);
        expect(voice.met).toBeNull();
        if (leave === 'drop') expect([...(voice.keyed ?? [])]).toEqual([]);
        m.sync(40);
        m.seek(15);
        expect([...(voice.met ?? [])]).toEqual([dot]);
        expect(voice.subjects.get(dot)?.reaches).toBe(true);
      });

  it('pages a motion meeting of an object subject marked as one, so a seek back skips it once collected', () => {
    const store = memoryStore();
    const m = mix<Dot, P>(kit<P>({ x: sum() }), {
      name: 'm',
      history: { ms: 100, store },
      keyOf: (d) => d.id as string,
    });
    m.sync(0);
    m.cue({ patch: spring<Dot, P, number>('x', { from: 0, to: 10 }), stagger: () => 500 });
    const dot: Dot = { id: 'a' };
    m.sync(10);
    m.probe(dot);
    m.sync(20);
    m.drop(dot);
    for (let t = 40; t <= 400; t += 20) m.sync(t);
    const met = [...store.held.values()].filter((p) => p.stream === 'met');
    expect(met).toHaveLength(1);
    expect(met.map(objectPage)).toEqual([true]);
  });
});

describe('a motion voice paused under history', () => {
  it('keeps a bounded log of a subject it lets go of again and again', () => {
    const m = mix<string, P>(kit<P>({ x: sum() }), { history: { ms: 50, tape: createHistory } });
    m.sync(0);
    m.cue({ patch: spring<string, P, number>('x', { from: 0, to: 10 }), stagger: () => 500 });
    m.sync(10);
    m.rate = 0;
    const voice = (mixerOf(m) as unknown as { cued: Voice<string, P>[] }).cued[0] as Voice<
      string,
      P
    >;
    for (let i = 0; i < 2000; i++) {
      m.sync(10 + i);
      m.probe('a');
      m.drop('a');
    }
    expect(voice.metRead?.length).toBeLessThan(200);
  });
});

describe('a motion voice paused under history, its subjects each met and let go of once', () => {
  const paused = () => {
    const m = mix<string, P>(kit<P>({ x: sum() }), { history: { ms: 50, tape: createHistory } });
    m.sync(0);
    m.cue({ patch: spring<string, P, number>('x', { from: 0, to: 10 }), stagger: () => 500 });
    m.sync(10);
    m.rate = 0;
    const cued = (mixerOf(m) as unknown as { cued: Voice<string, P>[] }).cued;
    return { m, voice: cued[0] as Voice<string, P> };
  };

  it('keeps a log bounded by the frames a seek can land on', () => {
    for (const across of [false, true]) {
      const { m, voice } = paused();
      for (let i = 0; i < 1000; i++) {
        m.sync(10 + i);
        m.probe(`s${i}`);
        // In the frame it was met, or in the next.
        m.drop(`s${across ? i - 1 : i}`);
      }
      expect(voice.metRead?.length ?? 0).toBeLessThan(200);
    }
  });

  it('puts one back at a seek between its meeting and its leaving, after a sweep', () => {
    const { m, voice } = paused();
    m.sync(20);
    m.probe('kept');
    m.sync(21);
    const between = (m as unknown as { seq: number }).seq;
    m.sync(22);
    m.drop('kept');
    for (let i = 0; i < 200; i++) {
      m.probe(`s${i}`);
      m.drop(`s${i}`);
    }
    expect(voice.metRead?.length).toBeLessThan(100);
    m.sync(23);
    m.seek({ frame: between });
    expect([...(voice.met ?? [])]).toContain('kept');
  });
});

describe('a staggered voice that plays on', () => {
  it('lets go of the records it listed while their origin was ahead, once all have passed', () => {
    const m = mix<Dot, P>(kit<P>({ x: sum() }));
    m.sync(0);
    m.cue({
      patch: patch<Dot, P, { n: number }>(100, (u, _s, st) => ({ x: u + st.state.n }), {
        writes: ['x'],
        state: () => ({ n: 1 }),
      }),
      loop: true,
      stagger: (d) => Number(d.id) * 5,
    });
    const voice = (mixerOf(m) as unknown as { cued: Voice<Dot, P>[] }).cued[0] as Voice<Dot, P>;
    const dots: Dot[] = Array.from({ length: 100 }, (_, i) => ({ id: String(i + 1) }));
    m.sync(1);
    for (const d of dots) m.probe(d);
    expect(voice.early?.size).toBe(100);
    for (let t = 20; t <= 700; t += 20) {
      m.sync(t);
      for (const d of dots) m.probe(d);
    }
    expect(voice.early).toBeNull();
  });

  /** A looping voice whose patch keeps state, slowing to a stop at 100 ms, `far` waiting past it. */
  const slowing = (far: number) => {
    const m = mix<Dot, P>(kit<P>({ x: sum() }));
    m.sync(0);
    const h = m.cue({
      patch: patch<Dot, P, { n: number }>(100, (u, _s, st) => ({ x: u + st.state.n }), {
        writes: ['x'],
        state: () => ({ n: 1 }),
      }),
      loop: true,
      stagger: (d) => (d.id === 'far' ? far : 20),
    });
    const voice = (mixerOf(m) as unknown as { cued: Voice<Dot, P>[] }).cued[0] as Voice<Dot, P>;
    return { m, h, voice };
  };

  for (const [where, far] of [
    ['that never comes', 1e6],
    ['still far ahead', 90],
  ] as const)
    for (const dropped of [true, false])
      it(`lets go of a passed record beside one ${where}, that one ${dropped ? 'dropped' : 'kept'}`, () => {
        const { m, h, voice } = slowing(far);
        const [near, other] = [{ id: 'near' }, { id: 'far' }];
        m.sync(1);
        if (where === 'that never comes') h.ramp(0, 200);
        m.probe(near);
        m.probe(other);
        expect(voice.early?.size).toBe(2);
        if (dropped) m.drop(other);
        for (let t = 10; t <= 80; t += 10) m.sync(t);
        // One far ahead but coming is visited once, at its own origin.
        const waits = where === 'still far ahead' ? 2 : 1;
        expect(voice.early?.size ?? 0).toBe(dropped ? 0 : waits);
        m.sync(120);
        expect(voice.early?.size ?? 0).toBe(dropped || waits === 2 ? 0 : 1);
      });

  for (const held of ['paused', 'not yet started'] as const)
    it(`holds no object subject’s record once it is collected, ${held}`, async () => {
      const m = mix<Dot, P>(kit<P>({ x: sum() }));
      m.sync(0);
      m.cue({
        patch: patch<Dot, P, { n: number }>(100, (u, _s, st) => ({ x: u + st.state.n }), {
          writes: ['x'],
          state: () => ({ n: 1 }),
        }),
        loop: true,
        stagger: () => 500,
        freeze: 'before',
        ...(held === 'paused' ? {} : { start: 1000 }),
      });
      const voice = (mixerOf(m) as unknown as { cued: Voice<Dot, P>[] }).cued[0] as Voice<Dot, P>;
      m.sync(1);
      m.rate = 0;
      for (let round = 0; round < 8; round++) {
        for (let i = 0; i < 100; i++) m.probe({ id: `${round}/${i}` });
        await new Promise((resolve) => setTimeout(resolve, 0));
        (globalThis as unknown as { gc: () => void }).gc();
      }
      expect(voice.made).toBe(800);
      expect(voice.early?.size).toBeLessThan(400);
    });
});

it.skipIf(globalThis.gc === undefined)(
  'lets a faded object go while continuing to exclude a held object',
  async () => {
    const m = mix<Dot, P>(kit<P>({ x: sum() }), { lanes: false });
    const h = m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }), loop: true });
    const kept: Dot = { id: 'kept' };
    m.sync(0);
    const fade = (dot: Dot) => {
      expect(m.probe(dot).x).toBe(1);
      h.fade({ subject: dot, over: 0 });
      return new WeakRef(dot);
    };
    fade(kept);
    const gone = fade({ id: 'gone' });
    for (let i = 1; i <= 10; i++) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      globalThis.gc?.();
      m.sync(i * 10);
    }
    expect(gone.deref()).toBeUndefined();
    expect(m.probe(kept).x).toBe(0);
  },
);

it.skipIf(globalThis.gc === undefined)(
  'lets an unregistered GPU subject go with history active',
  async () => {
    const m = mix<Dot, P>(kit({ x: sum() }), { history: { ms: 100, tape: createHistory } });
    const live = mixerOf(m) as unknown as Mixer<Dot, unknown>;
    const answers = new Answers(live);
    const kept: Dot = { id: 'kept' };
    let asked = 0;
    m.sync(0);
    m.cue({
      patch: patch<Dot, P>(100, () => ({ x: 1 }), { writes: ['x'] }),
      loop: true,
      target: () => {
        asked++;
        return true;
      },
    });
    const voice = live.cued[0];
    if (!voice) throw new Error('missing voice');
    const fold = (dot: Dot) => {
      answers.register([dot, kept]);
      answers.install(voice);
      answers.register([]);
      return new WeakRef(dot);
    };
    const stood = m.seq;
    const old = fold({ id: 'old' });
    for (let t = 10; t <= 100; t += 10) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      globalThis.gc?.();
      m.sync(t);
    }
    expect(old.deref()).toBeUndefined();
    answers.back(m.seq);
    answers.back(stood);
    answers.register([kept]);
    expect(answers.of(voice).reach).toBeNull();
    expect(asked).toBe(2);
  },
);
