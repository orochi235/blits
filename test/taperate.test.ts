import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { nextStamp, pruneTape } from '../src/engine/history/tape/tape.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import type { TapeMaker } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
const flat = patch<{ id: string }, Pose>(400, () => ({ x: 7 }), { writes: ['x'] });

for (const rate of [1, 2, 0.5])
  it(`plays a call again after a seek back inside history.ms at mix rate ${rate}`, () => {
    const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, every: 50, tape } });
    const shown = new Map<number, number>();
    for (let t = 0; t <= 3500; t += 20) {
      m.sync(t);
      if (t === 0) m.rate = rate;
      if (t === 3000) m.cue({ patch: flat });
      shown.set(t, m.probe(a).x);
    }
    const now = m.now;
    // 500 ms of mix time before the cue, 1000 or less back from now.
    const back = now - (500 * rate + 500 * rate);
    m.seek(back);
    expect(m.probe(a).x).toBe(0);
    const host = 3500 - (now - back) / rate;
    for (let t = host + 20; t <= 3500; t += 20) {
      m.sync(3500 + (t - host));
      expect(m.probe(a).x, `host ${t}`).toBe(shown.get(Math.round(t)));
    }
  });

it('stamps calls in host order after a seek to the mix time rate 0 holds', () => {
  const stamps: number[] = [];
  const spy: TapeMaker = (adapter, opts) => {
    const made = tape(adapter, opts);
    return {
      ...made,
      recordEntry(ops, label) {
        stamps.push(opts.now());
        made.recordEntry(ops, label);
      },
    };
  };
  const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, every: 50, tape: spy } });
  const held = patch<{ id: string }, Pose>(0, () => ({ x: 7 }), { writes: ['x'] });
  for (let t = 0; t <= 300; t += 20) {
    m.sync(t);
    if (t === 100) m.rate = 0;
    if (t === 200) m.cue({ patch: held });
    // The mix reads 100 at every host time from 100 on: the seek stays where the host is.
    if (t === 220) m.seek(m.now);
    if (t === 240) m.cue({ patch: held });
  }
  expect(stamps).toEqual([...stamps].sort((p, q) => p - q));
  m.seek(60);
  m.seek(100);
  expect(m.probe(a).x).toBe(14);
});

for (const rate of [0.75, 1.5, 1 / 3])
  it(`reads the same mix time as a mix never sought, after seeking back and returning, at mix rate ${rate}`, () => {
    const run = (seeking: boolean) => {
      const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, every: 50, tape } });
      m.sync(0);
      m.rate = rate;
      const nows: number[] = [];
      for (let t = 20; t <= 1000; t += 20) {
        if (seeking && t > 100) {
          const at = m.now;
          m.seek(at - 30);
          m.seek(at);
        }
        m.sync(t);
        nows.push(m.now);
      }
      return nows;
    };
    expect(run(true)).toEqual(run(false));
  });

// The child a queue span plays in its cue frame is done by the next while rate 0 holds the clock,
// and a call played again in that next frame must not keep it on.
for (const lanes of [true, false])
  it(`lands what waits at a call played again while rate 0 holds the clock (lanes ${lanes})`, () => {
    const m = mix<{ id: string }, Pose>(K, { lanes, history: { ms: 2000, every: 50, tape } });
    const climb = patch<{ id: string }, Pose>(400, (ph) => ({ x: 1 + ph }), { writes: ['x'] });
    const shown: number[] = [];
    let s: ReturnType<typeof m.span> | undefined;
    for (let t = 0; t <= 80; t += 16) {
      m.sync(t);
      if (t === 16) m.rate = 0;
      if (t === 32) s = m.span({ name: 's', rate: 0.5, duration: 300, order: 'queue' });
      if (t === 48 && s) m.cue({ patch: climb, owner: s });
      if (t === 64) m.cue({ patch: climb, weight: 0 });
      shown.push(m.probe(a).x);
    }
    m.seek({ frame: m.seq - 4 });
    const got: number[] = [];
    for (let h = 96; h <= 144; h += 16) {
      m.sync(h);
      got.push(m.probe(a).x);
    }
    expect(got).toEqual(shown.slice(2));
  });

it('drops stamp metadata when a paused bounded tape evicts entries', () => {
  const bounded: TapeMaker = (adapter, opts) => tape(adapter, { ...opts, historyLimit: 10 });
  const m = mix<{ id: string }, Pose>(K, { history: { ms: 100, tape: bounded } }) as Mixer<
    { id: string },
    Pose
  >;
  m.sync(0);
  m.rate = 0;
  const h = m.cue({ patch: flat });
  for (let i = 1; i < 40; i++) {
    m.sync(i);
    h.weight = i / 40;
  }
  const { made } = m.transport.stamps as unknown as { made: Map<unknown, unknown> };
  expect(m.now).toBe(0);
  expect(made.size).toBe(10);
});

it.each([false, 'undefined', true] as const)(
  'keeps first-call stamps on branches at the same host time, ids %s',
  (ids) => {
    const maker: TapeMaker = (adapter, opts) => {
      const recorded = tape(adapter, opts);
      if (!ids) return recorded;
      return {
        ...recorded,
        idAt(i) {
          const { undo, redo } = recorded.entries();
          return ids === true ? (i < undo.length ? undo[i] : redo[i - undo.length])?.id : undefined;
        },
      };
    };
    const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, tape: maker } }) as Mixer<
      { id: string },
      Pose
    >;
    const t = m.transport;
    m.sync(0);
    m.sync(100);
    const fork = m.seq;
    m.sync(100);
    const original = m.seq;
    m.cue({ patch: flat });
    m.cue({ patch: flat });
    const recorded = t.tape;
    if (recorded === undefined) throw new Error('missing tape');
    const k = recorded.timestampAt(0);
    if (k === undefined) throw new Error('missing original call');
    const oldId = recorded.idAt?.(0);
    m.seek({ frame: fork });
    m.cue({ patch: flat });
    if (ids === true) expect(recorded.timestampAt(0)).toBe(k);
    else expect(recorded.timestampAt(0)).toBeGreaterThan(k);
    recorded.goto(0);
    const branch = recorded
      .branches()
      .find((b) => (oldId === undefined ? b.timestamp === k : b.id === oldId));
    if (branch === undefined) throw new Error('missing original branch');
    recorded.switchBranch(branch.id);
    expect(nextStamp(t)?.seq).toBe(original);
  },
);

it('retains the selected branch stamp when its tape predecessor is pruned', () => {
  const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, tape } }) as Mixer<
    { id: string },
    Pose
  >;
  const t = m.transport;
  const recorded = t.tape;
  if (recorded === undefined) throw new Error('missing tape');
  m.sync(50);
  m.cue({ patch: flat });
  m.sync(100);
  m.cue({ patch: flat });
  const other = t.stamps.mint(40, { at: 40, u: 100, seq: 200, jump: false });
  if (other === undefined) throw new Error('missing branch stamp');
  t.stamps.put(other);
  pruneTape(t, recorded, 75);
  recorded.goto(0);
  expect(nextStamp(t)?.at).toBe(100);
});

it.each([false, true])(
  'preserves alternate heads when their predecessor leaves, bounded %s',
  (bounded) => {
    const maker: TapeMaker = (adapter, opts) =>
      tape(adapter, { ...opts, historyLimit: bounded ? 3 : 100 });
    const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, tape: maker } }) as Mixer<
      { id: string },
      Pose
    >;
    const t = m.transport;
    const recorded = t.tape;
    if (recorded === undefined) throw new Error('missing tape');
    m.sync(50);
    m.call('predecessor', () => {});
    m.sync(75);
    const fork = m.seq;
    m.sync(100);
    m.call('original head', () => {});
    m.seek({ frame: fork });
    m.call('alternate head', () => {});
    m.sync(125);
    m.call('filler', () => {});
    m.sync(150);
    m.call('last', () => {});
    if (!bounded) pruneTape(t, recorded, 60);
    recorded.goto(0);
    const branch = recorded.branches().find((b) => b.label === 'original head');
    if (branch === undefined) throw new Error('missing surviving original branch');
    recorded.switchBranch(branch.id);
    expect(nextStamp(t)?.u).toBe(100);
  },
);

it('releases evicted future stamps while the selected tape floor stays put', () => {
  // Model a tape with zero retained alternate branches using the published history package.
  const bounded: TapeMaker = (adapter, opts) =>
    tape(adapter, { ...opts, historyLimit: 5, branching: false });
  const m = mix<{ id: string }, Pose>(K, { history: { ms: 2000, tape: bounded } }) as Mixer<
    { id: string },
    Pose
  >;
  m.sync(0);
  m.call('root', () => {});
  const oldest = m.tape?.timestampAt(0);
  m.sync(1);
  const fork = m.seq;
  m.sync(2);
  for (let i = 2; i <= 70; i++) {
    m.call(`branch ${i}`, () => {});
    m.seek({ frame: fork });
  }
  const { made } = m.transport.stamps as unknown as { made: Map<unknown, unknown> };
  expect(m.tape?.timestampAt(0)).toBe(oldest);
  expect(m.transport.stamps.evictions).toBe(68);
  expect(made.size).toBe(2);
});

/** The bundled tape with an id for each call `has` gives one, or, with none, no `idAt` at all. */
function identified(has: ((id: number) => boolean) | undefined): TapeMaker {
  return (adapter, opts) => {
    const recorded = tape(adapter, opts);
    if (has === undefined) return recorded;
    return {
      ...recorded,
      idAt(i) {
        const { undo, redo } = recorded.entries();
        const id = (i < undo.length ? undo[i] : redo[i - undo.length])?.id;
        return id !== undefined && has(id) ? id : undefined;
      },
    };
  };
}

describe.each([
  ['no idAt', undefined],
  ['no id for any call', () => false],
  ['an id for every other call', (id: number) => id % 2 === 0],
  ['an id for every call', () => true],
] as const)(
  'two branches whose calls fall at the same host times, on a tape with %s',
  (_n, has) => {
    it('keep where each of their calls was made', () => {
      const m = mix<{ id: string }, Pose>(K, {
        history: { ms: 5000, tape: identified(has) },
      }) as Mixer<{ id: string }, Pose>;
      const t = m.transport;
      m.sync(0);
      m.sync(50);
      const fork = m.seq;
      const taped = m.tape as NonNullable<typeof m.tape>;
      /** Calls at host times `first`, 200 and 300, the first setting `rate`; answers where each was made. */
      const branch = (rate: number, first: number) => {
        const made: { at: number; seq: number }[] = [];
        const from = m.timestamp - 50;
        for (const h of [first, 200, 300]) {
          m.sync(from + h);
          m.call(`${rate}`, () => {
            if (h === first) m.rate = rate;
          });
          made.push({ at: m.now, seq: m.seq });
        }
        m.sync(from + 350);
        m.seek({ frame: fork });
        return made;
      };
      const one = branch(1, 100);
      const two = branch(2, 90);
      expect(two.map(({ at }) => at)).toEqual([90, 310, 510]);
      const pick = (rate: number) =>
        taped.switchBranch(taped.branches().find((b) => b.label === `${rate}`)?.id as number);
      for (const [rate, made] of [
        [1, one],
        [2, two],
        [1, one],
      ] as const) {
        pick(rate);
        for (const [i, { at, seq }] of made.entries()) {
          expect(nextStamp(t)).toMatchObject({ at, seq });
          m.seek(at);
          expect([rate, i, taped.undoDepth()]).toEqual([rate, i, i + 1]);
        }
        m.seek({ frame: fork });
      }
    });

    it('keep whose cue is on the branch picked', () => {
      const m = mix<{ id: string }, Pose>(K, { history: { ms: 5000, tape: identified(has) } });
      m.sync(0);
      m.sync(50);
      const fork = m.seq;
      const taped = m.tape as NonNullable<typeof m.tape>;
      const cued = [1, 2].map((n) => {
        const from = m.timestamp - 50;
        m.sync(from + 100 - 10 * n);
        m.call(`${n}`, () => {});
        m.sync(from + 200);
        m.call('between', () => {});
        m.sync(from + 300);
        const h = m.cue({ patch: flat });
        m.seek({ frame: fork });
        return h;
      });
      taped.switchBranch(taped.branches().find((b) => b.label === '1')?.id as number);
      m.seek(350);
      expect(cued.map((h) => h.state)).toEqual(['live', 'done']);
    });
  },
);

it.each([[10, 1], [20, 2], [100, 4]])(
  'keeps the new tape head’s stamp when a tape silently prunes before %i',
  (floor, removed) => {
    const maker: TapeMaker = (adapter, { onEvict: _ignored, ...opts }) => {
      const taped = tape(adapter, opts);
      return {
        ...taped,
        recordEntry(ops, label) {
          taped.recordEntry(ops, label);
          if (label === 'last') taped.prune(floor);
        },
      };
    };
    const m = mix<object, Pose>(K, { history: { ms: 1000, tape: maker } }) as Mixer<object, Pose>;
    const frames = [0, 10, 20, 30, 100].map((at) => {
      m.sync(at);
      m.call(at === 100 ? 'last' : `at ${at}`, () => {});
      return { at: m.now, u: m.transport.u, seq: m.seq };
    });
    const taped = m.transport.tape;
    expect(taped?.undoDepth()).toBe(5 - removed);
    taped?.goto(0);
    expect(nextStamp(m.transport)).toMatchObject(frames[removed] as object);
  },
);
