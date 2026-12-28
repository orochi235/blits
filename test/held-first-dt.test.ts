import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { Answers } from '../src/gpu/answers.js';
import { mixerOf } from '../src/gpu/engine.js';
import { Reads } from '../src/gpu/reads.js';
import {
  type Handle,
  type Mix,
  type MixOptions,
  mix,
  patch,
  type VoiceSpec,
} from '../src/index.js';
import { type C, K, type P } from './gpu-fixtures.js';

const early: C = { x: 0 };
const late: C = { x: 2 };

/**
 * A staggered voice 130 ms in and running back: `late` starts at 200, so it holds its first frame
 * until the clock turns, and `early` plays until 130. `dts` are those `late` was handed.
 */
function held(opts: MixOptions, spec: Partial<VoiceSpec<C, P>> = {}, stateful = false) {
  const dts: number[] = [];
  const m: Mix<C, P> = mix<C, P>(K, opts);
  m.sync(0);
  const at = (_p: number, c: C, s: { dt: number }) => {
    if (c === late) dts.push(s.dt);
    return { y: 1 };
  };
  const h: Handle<C> = m.cue({
    patch: stateful
      ? patch<C, P, { n: number }>(300, at, {
          writes: ['y'],
          state: () => ({ n: 0 }),
          step: () => {},
        })
      : patch<C, P>(300, at, { writes: ['y'] }),
    stagger: (c: C) => c.x * 100,
    rate: -1,
    seek: 130,
    ...spec,
  } as VoiceSpec<C, P>);
  const read = (t: number) => {
    m.sync(t);
    m.probe(early);
    m.probe(late);
  };
  return { m, h, dts, read };
}

describe.each([true, false])('a first read holding a first frame, lanes %s', (lanes) => {
  it('gets a dt of 0, and the gap between reads after', () => {
    const { dts, read } = held({ lanes });
    for (const t of [0, 40, 90]) read(t);
    expect(dts).toEqual([0, 40, 50]);
  });

  it('gets 0 for a voice that keeps state, and the gap since it after', () => {
    const { dts, read } = held({ lanes }, {}, true);
    for (const t of [0, 40, 90]) read(t);
    expect(dts).toEqual([0, 40, 90]);
  });

  it('gets 0 where the voice names the one subject', () => {
    const { dts, m } = held({ lanes }, { subjects: [late] });
    m.probe(late);
    expect(dts).toEqual([0]);
  });

  it('gets 0 for a subject met waiting, whose voice then turned back', () => {
    const { h, dts, read } = held({ lanes }, { rate: 1, seek: 20 });
    read(0);
    read(50);
    h.rate = -1;
    read(60);
    read(70);
    expect(dts).toEqual([0, 10]);
  });

  it('gets 0 where a ramp will turn the clock forward again', () => {
    const { h, dts, read, m } = held({ lanes });
    h.ramp(1, 100);
    m.sync(10);
    read(20);
    expect(dts).toEqual([0]);
  });

  it('counts the first read after the hold from the read before it, or from its start', () => {
    const seen = held({ lanes });
    seen.read(0);
    seen.read(40);
    seen.h.rate = 1;
    // At 90 ms the clock was at 90 turning, so `late` starts at 150.
    seen.read(160);
    seen.read(176);
    expect(seen.dts).toEqual([0, 40, 120, 16]);

    const unread = held({ lanes });
    unread.m.sync(40);
    unread.h.rate = 1;
    unread.m.sync(160);
    unread.m.probe(late);
    expect(unread.dts).toEqual([10]);

    const stateful = held({ lanes }, {}, true);
    stateful.read(0);
    stateful.read(40);
    stateful.h.rate = 1;
    stateful.read(160);
    expect(stateful.dts).toEqual([0, 40, 10]);
  });

  it('gets 0 as its voice fades out from its start', () => {
    const { m, dts, read } = held({ lanes }, { fade: { out: 400 } });
    m.probe(early);
    for (const t of [100, 150, 200]) {
      m.sync(t);
      m.probe(early);
    }
    read(210);
    read(220);
    expect(dts).toEqual([0, 10]);
  });

  it.each([true, false])('gets 0 in a projection, read live first: %s', (first) => {
    const { m, dts, read } = held({ lanes, history: { ms: 5000, tape } });
    m.probe(early);
    if (first) read(0);
    m.sync(40);
    m.probe(early);
    if (first) m.probe(late);
    // A stateless read back is a first read, as for a voice that freezes before.
    for (const t of [60, 20]) {
      dts.length = 0;
      m.project(t).probe(late);
      expect(dts).toHaveLength(1);
      expect(dts[0]).toBe(first && t === 60 ? 20 : 0);
    }
  });

  it('gets 0 again after a seek back to before it was first read', () => {
    const { m, dts, read } = held({ lanes, history: { ms: 5000, tape } });
    m.probe(early);
    for (const t of [20, 40]) {
      m.sync(t);
      m.probe(early);
    }
    read(60);
    read(80);
    m.seek(30);
    m.probe(late);
    expect(dts).toEqual([0, 20, 0]);
  });

  it('is handed to a weight signal the same on the gpu', () => {
    let side: 'cpu' | 'gpu' = 'cpu';
    const seen = { cpu: [] as number[][], gpu: [] as number[][] };
    const { m, h } = held({ lanes }, {
      subjects: [early, late],
      weight: (c: C, s: { dt: number }) => {
        seen[side].at(-1)?.push(c.x, s.dt);
        return 1;
      },
    } as Partial<VoiceSpec<C, P>>);
    const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
    const list = [early, late];
    const answers = new Answers<C>(mixer);
    answers.register(list);
    const voices = [mixer.cued[0] as Voice<C, unknown>];
    const reads = new Reads<C>();
    reads.follow(mixer, () => answers);
    for (const t of [10, 40, 60, 260]) {
      m.sync(t);
      side = 'cpu';
      seen.cpu.push([]);
      for (const c of list) m.probe(c);
      side = 'gpu';
      seen.gpu.push([]);
      reads.read(mixer, voices, list, answers);
      reads.commit(voices, mixer, answers);
      if (t === 60) h.rate = 1;
    }
    expect(seen.cpu[0]?.slice(2)).toEqual([2, 0]);
    expect(seen.gpu).toEqual(seen.cpu);
  });
});

describe.each([true, false])('a step is never handed time that has not come, lanes %s', (lanes) => {
  /** The steps a stateful child is handed, read before and after each frame's `acts`. */
  function steps(
    spec: Partial<VoiceSpec<C, P>>,
    owned: boolean,
    acts: Record<number, (child: Handle<C>, owner: Handle<C>) => unknown>,
    until: number,
  ) {
    const dts: [at: number, dt: number][] = [];
    const m: Mix<C, P> = mix<C, P>(K, { lanes });
    m.sync(0);
    const owner = m.owns({}) as unknown as Handle<C>;
    const child = m.cue({
      patch: patch<C, P, { n: number }>(300, (_p, _c, s) => ({ y: s.state.n }), {
        writes: ['y'],
        state: () => ({ n: 0 }),
        step: (s, dt) => {
          dts.push([m.now, dt]);
          s.n += dt;
        },
      }),
      ...(owned && { owner }),
      ...spec,
    } as VoiceSpec<C, P>);
    for (let t = 0; t <= until; t += 20) {
      m.sync(t);
      m.probe(early);
      acts[t]?.(child, owner);
      m.probe(early);
    }
    return dts;
  }

  it.each([0, -1])(
    'a child set to rate %s waiting, its owner then sought before its start',
    (rate) => {
      const dts = steps(
        { start: 100, freeze: 'before' },
        true,
        {
          60: (c) => {
            c.rate = rate;
          },
          80: (c) => rate < 0 && c.seek(0),
          260: (_c, o) => o.seek(80),
        },
        320,
      );
      expect(dts.filter(([, dt]) => !(dt >= 0))).toEqual([]);
      // Nothing until the owner reaches the start again, at 280, and every ms from there.
      const after = dts.filter(([at]) => at > 260);
      if (rate === 0)
        expect(after).toEqual([
          [300, 20],
          [320, 20],
        ]);
    },
  );

  it('a child past its end that runs back, then turns before it gets there', () => {
    const dts = steps(
      { start: 400, freeze: 'after' },
      false,
      {
        60: (c) => {
          c.rate = -1;
        },
        320: (c) => c.seek(350),
        400: (c) => c.ramp(1, 100),
      },
      600,
    );
    expect(dts.filter(([, dt]) => !(dt >= 0 && dt < Infinity))).toEqual([]);
  });

  it.each([-1, 2])('a child sought past its end, then set to rate %s, stays there', (rate) => {
    const acts = {
      40: (c: Handle<C>) => c.seek(350),
      360: (c: Handle<C>) => {
        c.rate = rate;
      },
    };
    const dts = steps({ freeze: 'after' }, false, acts, 400);
    // The seek steps its one pass whole, and nothing after.
    expect(dts).toEqual([
      [20, 20],
      [40, 20],
      [40, 300],
    ]);
  });

  it('a child run back from its end steps to it again once it gets there again', () => {
    const acts = {
      340: (c: Handle<C>) => {
        c.rate = -1;
      },
      500: (c: Handle<C>) => {
        c.rate = 1;
      },
    };
    const dts = steps({ freeze: 'after' }, false, acts, 700);
    // To its end at 300, then from there once it is back inside its pass, and to its end at 620.
    expect(dts.reduce((sum, [, dt]) => sum + dt, 0)).toBe(620);
    expect(dts.at(-1)).toEqual([620, 20]);
  });

  it('a child sought past its end while it waited, then set to another rate, stays there', () => {
    const acts = {
      40: (c: Handle<C>) => c.seek(350),
      360: (c: Handle<C>) => {
        c.rate = -1;
      },
    };
    const dts = steps({ start: 100, freeze: 'after' }, false, acts, 400);
    expect(dts.reduce((sum, [, dt]) => sum + dt, 0)).toBe(300);
  });

  it('an owned child sought past its end, then given new rates above and below, stays there', () => {
    const acts = {
      280: (c: Handle<C>) => c.seek(350),
      360: (c: Handle<C>) => {
        c.rate = 2;
      },
      400: (_c: Handle<C>, o: Handle<C>) => {
        o.rate = 0;
      },
    };
    const dts = steps({ freeze: 'both' }, true, acts, 500);
    expect(dts.filter(([at]) => at > 280)).toEqual([]);
  });

  it('a child at its end, its owner sought past it and then stopped, stays there', () => {
    const acts = {
      20: (_c: Handle<C>, o: Handle<C>) => o.seek(350),
      340: (_c: Handle<C>, o: Handle<C>) => {
        o.rate = 0;
      },
    };
    const dts = steps({ freeze: 'after' }, true, acts, 500);
    expect(dts.filter(([at]) => at > 20)).toEqual([]);
  });
});
