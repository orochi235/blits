import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { level } from '../src/engine/mix/signals/signals.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { MixOptions } from '../src/types.js';
import { spring, tween } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';
import { memoryStore } from './store.js';

interface Dot {
  id: string;
}
interface Pose {
  x: number;
  y: number;
  z: number;
  g: number;
}
type M = Mixer<Dot, Pose>;

const K = kit<Pose>({ x: sum(), y: sum(), z: sum(), g: mul() });
const ramp = (ms: number) =>
  keys<Dot, Pose>(ms, [
    { at: 0, delta: { z: 0 } },
    { at: 1, delta: { z: 10 } },
  ]);
const still = () => patch<Dot, Pose>(0, () => ({ y: 1 }), { writes: ['y'] });
const counter = () =>
  patch<Dot, Pose, { n: number }>(0, (_p, _s, s) => ({ y: s.state.n }), {
    writes: ['y'],
    state: () => ({ n: 0 }),
    pack: (s) => s.n,
    unpack: (n) => ({ n: n as number }),
    step: (s, _dt, _subject, setting) => {
      s.n++;
      setting.send(s.n);
    },
  });

/** Each way a voice comes and goes; `later` runs 100 ms on, and every voice is out soon after. */
type Play = (m: M, dots: readonly Dot[]) => undefined | (() => void);
const plays: Record<string, Play> = {
  'a pass': (m) => void m.cue({ patch: ramp(100) }),
  'a pass over named subjects': (m, dots) => void m.cue({ patch: ramp(100), subjects: dots }),
  'a fade': (m) => {
    const h = m.cue({ patch: still() });
    return () => h.fade({ over: 50 });
  },
  'a fade of 0': (m, [a]) => {
    const h = m.cue({ patch: still(), subjects: [a as Dot] });
    return () => h.fade({ over: 0 });
  },
  'a cue canceled before its start': (m) => {
    const h = m.cue({ patch: still(), start: 1e9 });
    return () => h.fade({ over: 0 });
  },
  'a patch with state': (m) => {
    const h = m.cue({ patch: counter() });
    return () => h.fade({ over: 50 });
  },
  'a spring': (m) => {
    const h = m.cue({ patch: spring<Dot, Pose, number>('x', { from: 0, to: 10 }) });
    return () => h.fade({ over: 50 });
  },
  'a spring retargeted': (m, [a]) => {
    const s = spring<Dot, Pose, number>('x', { from: 0, to: 10 });
    const h = m.cue({ patch: s });
    return () => {
      s.to(a as Dot, 20);
      h.fade({ over: 50 });
    };
  },
  'a tween': (m, dots) => {
    const h = m.cue({
      patch: tween<Dot, Pose, number>('x', { from: 0, to: 1, ms: 100 }),
      subjects: dots,
    });
    return () => h.fade({ over: 50 });
  },
  'a subject faded out': (m, [a, b]) => {
    const h = m.cue({ patch: still() });
    return () => {
      h.fade({ subject: a as Dot, over: 20 });
      h.fade({ subject: b as Dot, over: 0 });
      h.fade({ over: 50 });
    };
  },
  'a score': (m) => {
    m.cue({ patch: ramp(60), score: 's', name: 'one' });
    m.cue({ patch: ramp(40), score: 's', anchor: { start: { after: 'one' } } });
  },
  'an anchor out': (m) => {
    m.cue({ patch: ramp(100), name: 'one' });
    m.cue({ patch: still(), anchor: { out: { of: 'one', mark: 'end' } } });
  },
  'an owner': (m) => {
    const owner = m.owns({});
    m.cue({ patch: ramp(400), owner });
    m.cue({ patch: still(), owner });
    return () => owner.fade({ over: 50 });
  },
  'a span': (m) => {
    const owner = m.span({ duration: 120 });
    m.cue({ patch: ramp(50), owner });
    m.cue({ patch: ramp(100), owner });
  },
  'an arc': (m) => {
    const arc = m.arc({
      enter: { patch: ramp(30) },
      active: { patch: ramp(50), loop: true },
      exit: { patch: ramp(30) },
      hold: 'open',
      score: 'arc',
    });
    return () => arc.release();
  },
  'a blend': (m) => {
    const by = level<Dot>(0.4);
    m.blend([ramp(100), ramp(100)], by);
  },
  'a role': (m) => {
    m.cue({ patch: ramp(100), role: 'r', weight: 0.5 });
    m.cue({ patch: ramp(100), role: 'r', weight: () => 1 });
  },
  'a ball': (m, dots) => {
    for (const d of dots) m.place(d);
    const h = m.cue({ patch: still(), within: { x: 0, y: 0, r: 5 }, weight: () => 0.5 } as never);
    return () => h.fade({ over: 50 });
  },
  hits: (m) =>
    void m.cue({ patch: ramp(100), hits: [{ at: 50 }], marks: { hit: 50 }, tags: ['t'] } as never),
  'from the current pose': (m, dots) =>
    void m.cue({
      patch: ramp(100),
      from: 'current',
      subjects: dots,
    }),
  'a replacement': (m, dots) => {
    const spec = { from: 0, to: 10 };
    m.cue({ patch: spring<Dot, Pose, number>('x', spec), subjects: dots, tags: ['r'] });
    return () => {
      const patch = spring<Dot, Pose, number>('x', spec);
      m.cue({ patch, subjects: dots, replaces: 'r' }).fade({ over: 50 });
    };
  },
  'a handle driven': (m) => {
    const h = m.cue({ patch: counter() });
    return () => {
      h.seek(20);
      h.rate = 2;
      h.weight = 0.5;
      h.ramp(1, 20);
      h.fade({ over: 50 });
    };
  },
  'a stagger': (m, dots) => {
    const h = m.cue({ patch: still(), stagger: (d) => dots.indexOf(d) * 10 });
    return () => h.fade({ over: 50 });
  },
};

const histories: Record<string, () => MixOptions['history']> = {
  'no history': () => undefined,
  history: () => ({ ms: 100 }),
  'history with a tape': () => ({ ms: 100, every: 40, inputs: true, tape }),
  'a store': () => ({
    // With a tape too, a store keeps every recorded call, and so what the call was made with.
    ms: 100,
    every: 40,
    store: memoryStore(),
    revive: () => never(),
  }),
};

const gc = globalThis.gc as () => void;
async function collected(refs: readonly WeakRef<object>[]): Promise<void> {
  for (let i = 0; i < 12 && refs.some((r) => r.deref() !== undefined); i++) {
    await new Promise((r) => setTimeout(r, 0));
    gc();
  }
}

/** The shortest way from `root` to `goal` by what each object holds, for a failure to say who holds it. */
function wayTo(root: object, goal: object): string {
  const from = new Map<object, [object, string] | null>([[root, null]]);
  const queue = [root];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    const o = at;
    if (o === goal) {
      const path: string[] = [];
      for (let k = from.get(o); k != null; k = from.get(k[0])) path.unshift(k[1]);
      return path.join('');
    }
    const meet = (v: unknown, name: string) => {
      if ((typeof v !== 'object' && typeof v !== 'function') || v === null || from.has(v)) return;
      from.set(v, [o, name]);
      queue.push(v);
    };
    if (o instanceof WeakRef || ArrayBuffer.isView(o)) continue;
    if (o instanceof Map)
      for (const [k, v] of o) {
        meet(k, '.key()');
        meet(v, '.get()');
      }
    if (o instanceof Set) for (const v of o) meet(v, '.in()');
    for (const k of Reflect.ownKeys(o)) {
      const d = Object.getOwnPropertyDescriptor(o, k);
      if (d !== undefined && 'value' in d) meet(d.value, `.${String(k)}`);
    }
  }
  return 'a closure, a private field or a module';
}

/** Plays `play`, then on until nothing can reach what it made; its voices come back held weakly. */
function run(
  play: Play,
  opts: MixOptions,
  ways: { marks: boolean; drop: boolean; seek?: boolean },
) {
  const m = mix<Dot, Pose>(K, {
    ...opts,
    keyOf: (d: unknown) => (d as Dot).id,
    name: 'm',
  }) as unknown as M;
  // One voice the mix keeps, so nothing is let go of only because the mix stood empty.
  m.cue({ patch: still(), name: 'kept' });
  const other = { id: 'other' };
  const made = new Map<number, WeakRef<object>>();
  let dots: Dot[] = ['a', 'b', 'c'].map((id) => ({ id }));
  const read = () => {
    for (const d of [other, ...dots]) m.probe(d);
    m.pull([other, ...dots], { x: new Float64Array(4) } as never);
    if (ways.marks) m.marks(0, 1e6);
  };
  const note = () => {
    for (const v of [...m.cued, ...m.gone])
      if (v.spec.name !== 'kept' && !made.has(v.id)) made.set(v.id, new WeakRef(v));
  };
  m.sync(0);
  if (ways.marks)
    m.book({ clock: () => m.timestamp, ahead: 50, late: 20, take: () => {} } as never);
  read();
  if (opts.history?.store !== undefined) {
    const cue = m.cue;
    m.cue = ((spec: object) =>
      cue.call(
        m,
        ('owner' in spec ? spec : { ...spec, as: { kind: 'voice', data: null } }) as never,
      )) as never;
  }
  let later = play(m, dots);
  for (let t = 20; t <= 400; t += 20) {
    m.sync(t);
    note();
    if (t === 100) {
      later?.();
      later = undefined;
    }
    if (ways.seek && t === 120) m.cue({ patch: still() });
    if (ways.seek && t === 140) {
      m.seek(110);
      read();
      note();
      // A call behind the tape's end starts a branch, and the voice cued at 120 is in no other.
      m.cue({ patch: ramp(20) });
    }
    read();
    note();
  }
  const refs = dots.map((d) => new WeakRef<object>(d));
  if (ways.drop) for (const d of dots) m.drop(d);
  dots = [];
  for (let t = 440; t <= 2000; t += 40) {
    m.sync(t);
    read();
    m.drain();
  }
  return { m, voices: [...made.values()], dots: refs };
}

const never = (): never => {
  throw new Error('nothing here seeks a voice back');
};

/** Kinds of voice a store leaves in memory while history reaches them: see `VoiceSpec.as`. */
const unpaged = ['an owner', 'a span', 'an arc', 'a blend', 'a score', 'an anchor out'];

describe('what a mix lets go of, nothing in the engine holds', () => {
  for (const [kept, history] of Object.entries(histories))
    for (const [name, play] of Object.entries(plays)) {
      if (kept === 'a store' && unpaged.includes(name)) continue;
      it(`${name}, under ${kept}`, async () => {
        const runs = [true, false].flatMap((lanes) =>
          [true, false].flatMap((marks) =>
            [true, false].map((drop) => {
              const h = history();
              const r = run(play, { lanes, ...(h ? { history: h } : {}) }, { marks, drop });
              expect(r.voices.length).toBeGreaterThan(0);
              return { ...r, said: `lanes ${lanes}, marks ${marks}, dropped ${drop}` };
            }),
          ),
        );
        await collected(runs.flatMap((r) => [...r.voices, ...r.dots]));
        const held = runs.flatMap((r) =>
          [...r.voices, ...r.dots].flatMap((ref) => {
            const o = ref.deref();
            return o === undefined ? [] : [`${r.said}: ${wayTo(r.m, o)}`];
          }),
        );
        expect(held).toEqual([]);
      });
    }

  for (const [name, play] of Object.entries(plays))
    it(`${name}, after a seek back and a new branch`, async () => {
      const runs = [true, false].map((drop) => ({
        ...run(
          play,
          { history: { ms: 100, every: 40, inputs: true, tape } },
          { marks: true, drop, seek: true },
        ),
        said: `dropped ${drop}`,
      }));
      await collected(runs.flatMap((r) => [...r.voices, ...r.dots]));
      const held = runs.flatMap((r) =>
        [...r.voices, ...r.dots].flatMap((ref) => {
          const o = ref.deref();
          return o === undefined ? [] : [`${r.said}: ${wayTo(r.m, o)}`];
        }),
      );
      expect(held).toEqual([]);
    });

  // A store's reach has no end, so a seek may put back a mix dropped at any time before.
  for (const [kept, history] of Object.entries(histories).filter(([kept]) => kept !== 'a store'))
    it(`a mix dropped off a shared transport, under ${kept}`, async () => {
      const h = history();
      const opts = { keyOf: (d: unknown) => (d as Dot).id };
      const shared = transport(h ? { history: h } : {});
      const stays = mix<Dot, Pose>(K, { ...opts, transport: shared, name: 'stays' });
      stays.cue({ patch: still() });
      const dot = { id: 'a' };
      const refs = Object.values(plays).map((play, i) => {
        const m = mix<Dot, Pose>(K, { ...opts, transport: shared, name: `m${i}` });
        play(m as unknown as M, [dot, { id: 'b' }, { id: 'c' }]);
        shared.sync(i * 20 + 10);
        m.probe(dot);
        shared.drop(m);
        return new WeakRef<object>(m);
      });
      for (let t = 600; t <= 4000; t += 40) {
        shared.sync(t);
        stays.probe(dot);
      }
      await collected(refs);
      const held = refs.flatMap((ref, i) => {
        const o = ref.deref();
        return o === undefined ? [] : [`${Object.keys(plays)[i]}: ${wayTo(shared, o)}`];
      });
      expect(held).toEqual([]);
    });
});

/** Plays `play` over subjects read once, at 50, and kept by the host but never read or dropped again. */
function readOnce(play: Play, opts: MixOptions, key: (id: string) => Dot, seek = false) {
  const m = mix<Dot, Pose>(K, {
    ...opts,
    keyOf: (d: unknown) => (d as Dot).id ?? d,
  }) as unknown as M;
  m.cue({ patch: still(), name: 'kept' });
  const dots = ['a', 'b', 'c'].map(key);
  const other = key('other');
  const made = new Map<number, WeakRef<object>>();
  m.sync(0);
  let later = play(m, dots);
  for (let t = 20; t <= 2000; t += 20) {
    m.sync(t);
    for (const v of [...m.cued, ...m.gone])
      if (v.spec.name !== 'kept' && !made.has(v.id)) made.set(v.id, new WeakRef(v));
    if (t === 60) for (const d of dots) m.probe(d);
    if (t === 100) {
      later?.();
      later = undefined;
    }
    if (seek && t === 140) {
      m.seek(110);
      // A call behind the tape's end starts a branch, so nothing seeks ahead again.
      m.cue({ patch: ramp(20) });
    }
    m.probe(other);
  }
  return { m, dots, voices: [...made.values()] };
}

describe('a subject read once and kept holds no voice let go of since', () => {
  const keys: Record<string, (id: string) => Dot> = {
    'an object': (id) => ({ id }),
    'a string': (id) => id as unknown as Dot,
  };
  for (const [kept, history] of Object.entries(histories).filter(([kept]) => kept !== 'a store'))
    for (const [name, play] of Object.entries(plays))
      it(`${name}, under ${kept}`, async () => {
        const runs = [true, false].flatMap((lanes) =>
          Object.entries(keys).map(([as, key]) => {
            const h = history();
            const r = readOnce(play, { lanes, ...(h ? { history: h } : {}) }, key);
            expect(r.voices.length).toBeGreaterThan(0);
            return { ...r, said: `lanes ${lanes}, ${as}` };
          }),
        );
        await collected(runs.flatMap((r) => r.voices));
        const held = runs.flatMap((r) =>
          r.voices.flatMap((ref) => {
            const o = ref.deref();
            if (o === undefined) return [];
            // A WeakMap's entries are out of `wayTo`'s sight, so it starts at each chain too.
            const chains = r.dots.map((d) => wayTo(r.m.chains.get(d) ?? {}, o));
            return [`${r.said}: ${wayTo(r.m, o)}; chains ${chains}`];
          }),
        );
        expect(held).toEqual([]);
      });
});

describe('a subject read once and not again after a seek back holds no voice let go of', () => {
  for (const [name, play] of Object.entries(plays))
    it(name, async () => {
      const runs = [true, false].map((lanes) => {
        const history = { ms: 100, every: 40, inputs: true, tape };
        const r = readOnce(play, { lanes, history }, (id) => ({ id }), true);
        return { ...r, said: `lanes ${lanes}` };
      });
      await collected(runs.flatMap((r) => r.voices));
      const held = runs.flatMap((r) =>
        r.voices.flatMap((ref) => {
          const o = ref.deref();
          if (o === undefined) return [];
          const chains = r.dots.map((d) => wayTo(r.m.chains.get(d) ?? {}, o));
          return [`${r.said}: ${wayTo(r.m, o)}; chains ${chains}`];
        }),
      );
      expect(held).toEqual([]);
    });
});

describe('sweeping idle chains changes no pose', () => {
  /** What subjects left idle for a while read, then on: back through 0, held, and sought back. */
  const poses = (play: Play, opts: MixOptions, swept: boolean) => {
    const m = mix<Dot, Pose>(K, { ...opts, keyOf: (d: unknown) => (d as Dot).id }) as unknown as M;
    if (!swept)
      Object.defineProperty(m.idleSweep, 'again', { get: () => false, set: () => undefined });
    const dots = ['a', 'b', 'c'].map((id) => ({ id }));
    const said: unknown[] = [];
    const read = () => said.push(dots.map((d) => ({ ...m.probe(d) })));
    m.cue({ patch: counter(), name: 'first' });
    m.sync(0);
    let later = play(m, dots);
    m.cue({ patch: ramp(3000), role: 'r', weight: 0.5, name: 'last' });
    let host = 0;
    const on = (n: number) => {
      for (let i = 0; i < n; i++) {
        host += 20;
        m.sync(host);
      }
    };
    on(3);
    read();
    on(2);
    later?.();
    later = undefined;
    for (let i = 0; i < 12; i++) {
      // Voices of its own coming and going, so the steps since an idle chain was linked add up.
      m.cue({ patch: ramp(30) });
      on(4);
    }
    read();
    on(1);
    read();
    if (opts.history?.tape !== undefined) {
      m.seek(m.now - 60);
      on(10);
      read();
      m.rate = -1;
      on(2);
      read();
      on(10);
    }
    m.rate = 0;
    on(5);
    read();
    m.rate = 1;
    on(20);
    read();
    return said;
  };
  for (const [kept, history] of Object.entries(histories).filter(([kept]) => kept !== 'a store'))
    for (const [name, play] of Object.entries(plays))
      it(`${name}, under ${kept}`, () => {
        for (const lanes of [true, false]) {
          const opts = () => {
            const h = history();
            return { lanes, ...(h ? { history: h } : {}) };
          };
          expect(poses(play, opts(), true)).toEqual(poses(play, opts(), false));
        }
      });
});

it('sweeps many idle subjects a share at a time, on lanes and off, by object and by id', async () => {
  for (const lanes of [true, false])
    for (const key of [(i: number) => ({ id: `${i}` }), (i: number) => `${i}` as unknown as Dot]) {
      const m = mix<Dot, Pose>(K, { lanes }) as unknown as M;
      m.cue({ patch: still(), name: 'kept' });
      const dots = Array.from({ length: 1000 }, (_, i) => key(i));
      m.sync(0);
      const refs = (() => {
        m.cue({ patch: counter() }).fade({ over: 50 });
        for (const d of dots) m.probe(d);
        return m.cued.filter((v) => v.spec.name !== 'kept').map((v) => new WeakRef<object>(v));
      })();
      const holds = (d: Dot) => {
        for (let r = m.chains.get(d) ?? null; r !== null; r = r.next)
          if (r.voice !== null && (r.voice as { spec: { name?: string } }).spec.name !== 'kept')
            return true;
        return false;
      };
      const holding = () => dots.filter(holds).length;
      expect(holding()).toBe(1000);
      m.sync(100);
      m.sync(101);
      m.sync(102);
      const left = holding();
      expect(left).toBeGreaterThan(0);
      expect(left).toBeLessThan(1000);
      for (let t = 120; t <= 600; t += 20) m.sync(t);
      expect(holding()).toBe(0);
      // Lanes let go of a finished voice as they next fill.
      expect(m.probe(dots[7] as Dot).y).toBe(1);
      await collected(refs);
      expect(refs.map((r) => r.deref() === undefined)).toEqual([true]);
    }
});

/** A mix of one voice kept, and one let go of once `m` is past `over`, which `read` is given to read. */
function brief(opts: MixOptions, read: (m: M) => void, over = 50) {
  const m = mix<Dot, Pose>(K, {
    ...opts,
    keyOf: (d: unknown) => (d as Dot).id ?? d,
  }) as unknown as M;
  m.sync(0);
  const h = m.cue({ patch: counter() });
  const ref = new WeakRef<object>(m.cued[0] as object);
  m.cue({ patch: still(), name: 'kept' });
  read(m);
  h.fade({ over });
  return { m, ref };
}

it('ends a sweep however fast the host brings new ids', async () => {
  const id = (s: string) => s as unknown as Dot;
  const { m, ref } = brief({ lanes: false }, (m) => m.probe(id('idle')), 500);
  for (let f = 1; f <= 200; f++) {
    // Voices of its own keep a sweep under way as the first one ends.
    if (f % 5 === 0) m.cue({ patch: ramp(10) });
    m.sync(f * 5);
    for (let i = 0; i < 100; i++) {
      m.probe(id(`${f}:${i}`));
      if (f > 10) m.drop(id(`${f - 10}:${i}`));
    }
  }
  await collected([ref]);
  expect(ref.deref() === undefined).toBe(true);
  // Read after, so the mix itself was not collected.
  expect(m.probe(id('idle')).y).toBe(1);
});

it('ends a sweep within 256 syncs of a crowd dropped, or let go of by the host', async () => {
  for (const lanes of [true, false]) {
    const idle = { id: 'idle' };
    const { m, ref } = brief({ lanes }, (m) => {
      const crowd = Array.from({ length: 40_000 }, (_, i) => ({ id: `${i}` }));
      m.probe(idle);
      for (const d of crowd) m.probe(d);
      for (const d of crowd) m.drop(d);
    });
    const other = { id: 'other' };
    for (let f = 1; f <= 260; f++) {
      m.sync(f * 20);
      m.probe(other);
    }
    await collected([ref]);
    expect(ref.deref() === undefined).toBe(true);
    expect(m.probe(idle).y).toBe(1);
  }
});

it('lets go of a voice at the head of a chain pulled once and since only probed', async () => {
  for (const lanes of [true, false])
    for (const history of [undefined, { ms: 100, tape }]) {
      const dot = { id: 'a' };
      const { m, ref } = brief({ lanes, ...(history ? { history } : {}) }, (m) => {
        m.pull([dot], { x: new Float64Array(1) } as never);
      });
      for (let t = 20; t <= 1000; t += 20) {
        m.sync(t);
        m.probe(dot);
      }
      await collected([ref]);
      expect(ref.deref() === undefined).toBe(true);
      const y = new Float64Array(1);
      m.pull([dot], { y } as never);
      expect(y[0]).toBe(1);
    }
});

it('gives a voice back its marks and its place in the queue where the tape cues it after it was let go of', () => {
  const m = mix<Dot, Pose>(K, { history: { ms: 200, tape } }) as unknown as M;
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  const h = m.cue({ patch: ramp(100), name: 'again' });
  m.sync(110);
  m.marks(0, 1e6);
  h.fade({ over: 0 });
  for (let t = 120; t <= 3000 && m.gone.length + m.cued.length > 0; t += 10) m.sync(t);
  // Held, the mix lets go of a voice cued and done in frames of the hold before the first it keeps.
  expect([...m.cued, ...m.gone]).toEqual([]);
  m.marks(0, 1e6);
  m.seek(20);
  m.rate = 1;
  m.seek(100);
  expect(m.cued.map((v) => v.spec.name)).toEqual(['again']);
  const listed = m.marks(0, 1e6).filter((k) => k.voice === m.cued[0]?.id);
  expect(listed.map((k) => k.mark)).toContain('start');
});

it('keeps a voice done in a hold while a frame before the hold still shows it, and gives it back', () => {
  const m = mix<Dot, Pose>(K, { history: { ms: 200, tape } }) as unknown as M;
  m.sync(0);
  m.sync(50);
  const h = m.cue({ patch: ramp(100), name: 'again' });
  m.marks(0, 1e6);
  m.sync(100);
  m.rate = 0;
  h.fade({ over: 0 });
  for (let t = 110; t <= 3000; t += 10) m.sync(t);
  expect(m.gone.map((v) => v.spec.name)).toEqual(['again']);
  m.marks(0, 1e6);
  m.seek(20);
  m.rate = 1;
  m.seek(80);
  expect(m.cued.map((v) => v.spec.name)).toEqual(['again']);
  const listed = m.marks(0, 1e6).filter((k) => k.voice === m.cued[0]?.id);
  expect(listed.map((k) => k.mark)).toContain('start');
});

it('releases expired score voices while a placed anchor is still playing', async () => {
  const clock = transport({ history: { ms: 100 } });
  const source = mix<Dot, Pose>(K, { transport: clock, lanes: false });
  const target = mix<Dot, Pose>(K, { transport: clock, lanes: false });
  const refs = (() => {
    const owner = source.owns({});
    source.cue({ patch: ramp(25), score: 'held', owner });
    source.cue({ patch: ramp(50), score: 'held' });
    clock.sync(0);
    clock.sync(60);
    return (source as M).gone.filter((v) => v.spec.score === 'held').map((v) => new WeakRef(v));
  })();
  expect(refs).toHaveLength(2);
  const reader = target.cue({
    patch: still(),
    anchor: { start: { of: { score: 'held' }, mark: 'end' } },
  });
  clock.sync(61);
  expect(reader.state).toBe('live');
  for (let t = 100; t <= 500; t += 40) clock.sync(t);
  expect(reader.state).toBe('live');
  await collected(refs);
  expect(
    refs.flatMap((ref) => {
      const held = ref.deref();
      return held === undefined ? [] : [wayTo(target, held)];
    }),
  ).toEqual([]);
});
