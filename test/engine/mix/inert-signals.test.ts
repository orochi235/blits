import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { gate, lag, slew } from '../../../src/engine/mix/signals/follow.js';
import { reading } from '../../../src/engine/mix/signals/reading.js';
import {
  input,
  inputChangedSince,
  level,
  peak,
  scale,
  share,
} from '../../../src/engine/mix/signals/signals.js';
import { awaitInputs, report, type Sleeper } from '../../../src/engine/mix/signals/sleepers.js';
import { ticker } from '../../../src/engine/time/transport/ticker.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Signal } from '../../../src/types.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
}
const PART = kit<Pose>({ gain: mul(), crawl: sum() });
interface Part {
  id: string;
}
const part: Part = { id: 'a' };

/** Crawl 10, held frozen after 100 ms, at the weight given. */
const held = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { crawl: 10 } },
    { at: 1, delta: { crawl: 10 } },
  ]);

function rig(weight: Signal<Part>, history = false) {
  const m = mix<Part, Pose>(PART, history ? { history: { ms: 10_000, tape } } : {});
  m.sync(0);
  m.cue({ patch: held(), weight, freeze: 'after' });
  const frame = (t: number) => {
    m.sync(t);
    return m.probe(part).crawl;
  };
  return { m, frame };
}

describe('inert while a drive runs the clock back', () => {
  const paused = (shared: boolean) => {
    const history = { ms: 10_000, tape };
    const t = shared ? transport({ history }) : undefined;
    const m = mix<Part, Pose>(PART, t ? { transport: t } : { history });
    const host = t ?? m;
    host.sync(0);
    m.cue({ patch: held(), freeze: 'after' });
    host.sync(50);
    m.probe(part);
    host.rate = 0;
    host.sync(60);
    expect(m.inert).toBe(true);
    return { m, host };
  };

  for (const shared of [false, true]) {
    const where = shared ? 'on a transport' : 'alone';
    it(`stays awake until the drive stops, ${where}`, () => {
      const { m, host } = paused(shared);
      host.rate = -1;
      host.rebase();
      host.sync(100);
      expect([m.inert, host.inert]).toEqual([false, false]);
      const was = m.now;
      host.sync(110);
      expect(m.now).toBe(was - 10);
      host.rate = 0;
      host.sync(120);
      host.sync(130);
      expect([m.inert, host.inert]).toEqual([true, true]);
    });

    it(`stays awake for a ramp on the drive, ${where}`, () => {
      const { m, host } = paused(shared);
      host.ramp(-1, 100);
      host.rebase();
      host.sync(100);
      expect([m.inert, host.inert]).toEqual([false, false]);
    });
  }
});

describe('inert under a signal weight', () => {
  it('sleeps on a level, and wakes when it is set', () => {
    const k = level<Part>(0.5);
    const { m, frame } = rig(k);
    frame(50);
    expect(m.inert).toBe(false);
    frame(200);
    expect(m.inert).toBe(true);
    let woke = 0;
    m.onWake(() => woke++);
    k.set(0.5);
    expect(woke).toBe(0);
    k.set(1);
    k.set(0.8);
    expect(woke).toBe(1);
    expect(m.inert).toBe(false);
    expect(frame(60_000)).toBeCloseTo(8, 9);
    expect(m.inert).toBe(true);
    k.set(0.1);
    expect(woke).toBe(2);
  });

  it('sleeps on an input only once it has reported a change', () => {
    let v = 0.5;
    const k = input<Part>(() => v);
    const { m, frame } = rig(k);
    frame(200);
    expect(m.inert).toBe(false);
    v = 0.7;
    k.touch();
    expect(frame(216)).toBeCloseTo(7, 9);
    expect(m.inert).toBe(true);
  });

  it('keeps the dependencies declared when a derived input is created', () => {
    const first = level<Part>(0.5);
    const dependencies = [first];
    const wrapper = input<Part>((s, x) => first(s, x), dependencies);
    dependencies[0] = level(1);
    wrapper.touch();
    const stamp = reading.inputs;
    wrapper.touch();
    expect(inputChangedSince(first, stamp)).toBe(true);
  });

  it('rests on a derived input after it reports and wakes on its source', () => {
    const source = level<Part>(0.5);
    const clamp = input<Part>((s, x) => Math.min(0.8, source(s, x)), [source]);
    const { m, frame } = rig(clamp);
    clamp.touch();
    expect(frame(200)).toBe(5);
    expect(m.inert).toBe(true);
    source.set(1);
    expect(m.inert).toBe(false);
    expect(frame(216)).toBe(8);
  });

  it('sees through peak, share and scale, and not through a plain function or a wrapper', () => {
    const k = level<Part>(0.5);
    const asleep = (w: Signal<Part>) => {
      const { m, frame } = rig(w);
      frame(200);
      return m.inert;
    };
    expect(asleep(peak(k, k))).toBe(true);
    expect(asleep(share(k, 0, 2))).toBe(true);
    expect(asleep(scale(k, 0, 2))).toBe(true);
    expect(asleep(() => 0.5)).toBe(false);
    expect(asleep(input((s: Part, x) => k(s, x), [k]))).toBe(false);
    expect(asleep(peak(k, () => 0))).toBe(false);
  });

  for (const [name, make] of [
    ['slew', (k: Signal<Part>) => slew(k, { riseMs: 100, fallMs: 100 })],
    ['lag', (k: Signal<Part>) => lag(k, { riseMs: 20, fallMs: 20 })],
  ] as const) {
    it(`sleeps on a landed ${name}, and a change after a long sleep still eases`, () => {
      const k = level<Part>(0);
      const { m, frame } = rig(make(k));
      frame(200);
      expect(m.inert).toBe(true);
      k.set(1);
      expect(m.project(60_000).probe(part).crawl).toBe(0);
      expect(m.probe(part).crawl).toBe(0);
      expect(frame(60_000)).toBe(0);
      expect(m.inert).toBe(false);
      const at = frame(60_016);
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(9);
      expect(m.inert).toBe(false);
      for (let t = 60_032; t < 62_000; t += 16) frame(t);
      expect(m.probe(part).crawl).toBe(10);
      expect(m.inert).toBe(true);
    });

    it(`stays awake while a ${name} is moving for a subject omitted from the current frame`, () => {
      const on = new Set<Part>();
      const k = input<Part>((s) => (on.has(s) ? 1 : 0));
      const { m, frame } = rig(make(k));
      const other: Part = { id: 'b' };
      const both = (t: number) => {
        frame(t);
        m.probe(other);
      };
      both(200);
      on.add(other);
      k.touch();
      both(216);
      frame(232);
      expect(m.inert).toBe(false);
      m.drop(other);
      frame(248);
      expect(m.inert).toBe(true);
    });
  }

  it('sleeps on a gate over a level', () => {
    const k = level<Part>(0.2);
    const { m, frame } = rig(gate(k, { on: 0.6, off: 0.4 }));
    frame(200);
    expect(m.inert).toBe(true);
    k.set(0.9);
    expect(frame(300)).toBe(10);
  });

  it('sleeps on a level under history, and seeks as a mix that never slept', () => {
    const k = level<Part>(0.5);
    const { m, frame } = rig(k, true);
    const awake = rig(k, true);
    frame(200);
    expect(m.inert).toBe(true);
    for (let t = 16; t < 50_000; t += 16) awake.frame(t);
    k.set(1);
    expect(m.inert).toBe(false);
    expect(frame(60_000)).toBeCloseTo(10, 9);
    expect(awake.frame(60_000)).toBeCloseTo(10, 9);
    for (const t of [55_000, 60_000]) {
      m.seek(t);
      awake.m.seek(t);
      expect(m.probe(part).crawl).toBeCloseTo(awake.m.probe(part).crawl, 9);
    }
  });

  for (const [name, make] of [
    ['slew', (k: Signal<Part>) => slew(k, { riseMs: 100, fallMs: 100 })],
    ['gate', (k: Signal<Part>) => gate(k, { on: 0.6, off: 0.4 })],
  ] as const)
    it(`never sleeps on a ${name} under history`, () => {
      const { m, frame } = rig(make(level<Part>(0.2)), true);
      frame(200);
      frame(400);
      expect(m.inert).toBe(false);
    });

  it('never sleeps while a live patch plays, whatever its weight', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose>(0, () => ({ crawl: 1 }), { writes: ['crawl'] }),
      weight: level(0.5),
    });
    m.sync(16);
    m.probe(part);
    expect(m.inert).toBe(false);
  });

  it('stops a ticker, and a set starts it', () => {
    const queue: ((t: number) => void)[] = [];
    const loop = ticker({
      raf: (fn) => queue.push(fn),
      caf: () => {
        queue.length = 0;
      },
    });
    const k = level<Part>(0.5);
    const { m } = rig(k);
    loop.add(m);
    loop.after(() => m.probe(part));
    for (let t = 16; t < 640; t += 16) queue.shift()?.(t);
    expect(queue.length).toBe(0);
    k.set(1);
    expect(queue.length).toBe(1);
  });
});

describe('a mix closed while asleep on a signal weight', () => {
  it('keeps its ticker waiting for input changes', () => {
    const queue: ((t: number) => void)[] = [];
    const loop = ticker({
      raf: (fn) => queue.push(fn),
      caf: () => {
        queue.length = 0;
      },
    });
    const k = level<Part>(0.5);
    const { m } = rig(k);
    loop.add(m);
    loop.after(() => m.probe(part));
    for (let t = 16; t < 640; t += 16) queue.shift()?.(t);
    expect(queue).toHaveLength(0);
    m.close();
    k.set(1);
    expect(queue).toHaveLength(1);
    queue.shift()?.(640);
    expect(m.probe(part).crawl).toBeGreaterThan(0);
  });
});

describe('a paused mix weighted by a level', () => {
  it('goes inert once its frames have read a change made while paused', () => {
    const k = level<Part>(0.5);
    const { m, frame } = rig(k);
    frame(200);
    m.rate = 0;
    frame(216);
    frame(232);
    k.set(0.3);
    expect(frame(248)).toBeCloseTo(3, 9);
    frame(264);
    expect(m.inert).toBe(true);
  });
});

describe('mixes asleep on different levels', () => {
  it('wakes only the mix whose level changed', () => {
    const ka = level<Part>(0.5);
    const kb = level<Part>(0.5);
    const a = rig(ka);
    const b = rig(kb);
    a.frame(200);
    b.frame(200);
    expect(a.m.inert).toBe(true);
    expect(b.m.inert).toBe(true);
    let wokeA = 0;
    let wokeB = 0;
    a.m.onWake(() => wokeA++);
    b.m.onWake(() => wokeB++);
    kb.set(0.7);
    expect(wokeA).toBe(0);
    expect(wokeB).toBe(1);
    expect(a.m.inert).toBe(true);
    ka.set(0.2);
    expect(wokeA).toBe(1);
  });

  it('still sees a change to its own level reported after its last sync', () => {
    const k = level<Part>(0.5);
    const { m, frame } = rig(k);
    frame(200);
    k.set(0.6);
    expect(m.inert).toBe(false);
  });
});

const holds = (crawl: number) => patch<Part, Pose>(0, () => ({ crawl }), { writes: ['crawl'] });

describe('reporting a batch of input changes', () => {
  it('publishes every input before a wake listener probes a blend', () => {
    const first = level<Part>(0.5);
    let value = 0.25;
    const second = input<Part>(() => value);
    second.touch();
    const batch = input<Part>(() => value, [first, second]);
    const a = rig(peak(first, second));
    a.frame(200);
    expect(a.m.inert).toBe(true);

    const b = mix<Part, Pose>(PART, { lanes: false });
    b.sync(0);
    b.blend([holds(0), holds(10)], second);
    expect(b.probe(part).crawl).toBeCloseTo(2.5);
    const poses: number[] = [];
    a.m.onWake(() => poses.push(b.probe(part).crawl));
    value = 0.75;
    batch.touch();
    expect(poses).toEqual([7.5]);
  });

  it('keeps a later stamp reported by a wake listener', () => {
    const first = level<Part>(0.5);
    const second = level<Part>(0.25);
    const batch = input<Part>(() => 0, [first, second]);
    const a = rig(first);
    const b = rig(second);
    a.frame(200);
    expect(a.m.inert).toBe(true);
    a.m.onWake(() => {
      b.frame(200);
      second.set(0.75);
    });
    batch.touch();
    expect(b.m.inert).toBe(false);
  });

  it('skips a waiting mix dropped by an earlier wake listener', () => {
    const k = level<Part>(0.5);
    const t = transport();
    const a = mix<Part, Pose>(PART, { transport: t });
    const b = mix<Part, Pose>(PART, { transport: t });
    t.sync(0);
    for (const m of [a, b]) m.cue({ patch: held(), weight: k, freeze: 'after' });
    t.sync(200);
    for (const m of [a, b]) {
      m.probe(part);
      expect(m.inert).toBe(true);
    }
    let wakes = 0;
    a.onWake(() => t.drop(b));
    b.onWake(() => wakes++);
    k.set(1);
    expect(wakes).toBe(0);
  });
});

describe('shared signal dependencies', () => {
  function layered() {
    const first = level<Part>(0.25);
    let a = input<Part>((s, setting) => first(s, setting), [first]);
    let b = input<Part>((s, setting) => first(s, setting), [first]);
    let edges = 0;
    for (let i = 0; i < 30; i++) {
      const [left, right] = [a, b];
      const parts = new Proxy([left, right], {
        get(target, key, receiver) {
          if ((key === '0' || key === '1') && ++edges > 1000)
            throw new Error('revisited shared dependencies');
          return Reflect.get(target, key, receiver);
        },
      });
      a = input((s, setting) => left(s, setting), parts);
      b = input((s, setting) => right(s, setting), parts);
    }
    return { first, a };
  }

  it('checks each shared dependency once when validating a weight', () => {
    const { a } = layered();
    expect(inputChangedSince(a, reading.inputs)).toBe(false);
  });

  it('rechecks a same-frame blend after an unrelated input changes', () => {
    const { a } = layered();
    const m = mix<Part, Pose>(PART, { lanes: false });
    m.sync(0);
    m.blend([holds(0), holds(10)], a);
    expect(m.probe(part).crawl).toBeCloseTo(2.5);
    level(0).set(1);
    expect(m.probe(part).crawl).toBeCloseTo(2.5);
    expect(m.inert).toBe(false);
  });

  it('rests and wakes on a deep graph of pure signal combinators', () => {
    const first = level<Part>(0.25);
    let a: Signal<Part> = first;
    let b: Signal<Part> = level(0.5);
    for (let i = 0; i < 30; i++) {
      const [left, right] = [a, b];
      a = peak(left, right);
      b = peak(right, left);
    }
    const { m } = rig(a);
    // A frozen voice can rest before a subject asks for its pose.
    m.sync(200);
    expect(m.inert).toBe(true);
    let wakes = 0;
    m.onWake(() => wakes++);
    first.set(1);
    expect(wakes).toBe(1);
    m.sync(216);
    expect(m.inert).toBe(true);
  });

  it('touches shared inputs and wakes a mix asleep on them', () => {
    const { first, a } = layered();
    const { m, frame } = rig(first);
    frame(200);
    expect(m.inert).toBe(true);
    let wakes = 0;
    m.onWake(() => wakes++);
    a.touch();
    expect(wakes).toBe(1);
  });
});

it('sweeps collected sleepers while live subscriptions are only replaced', () => {
  const a = {};
  const b = {};
  const sleeper = { nudge() {} };
  let collected = false;
  let deadReads = 0;
  const crowd = Array.from(
    { length: 64 },
    () =>
      ({
        deref() {
          if (!collected) return sleeper;
          deadReads++;
          return undefined;
        },
      }) as WeakRef<Sleeper>,
  );
  for (const ref of crowd) awaitInputs(ref, [a, b]);
  collected = true;
  const live = new WeakRef(sleeper);
  for (let i = 0; i < 130; i++) awaitInputs(live, [a]);
  expect(deadReads).toBe(crowd.length);
  report([b]);
  expect(deadReads).toBe(crowd.length);
});

it.each([true, false])(
  'evaluates a shared peak graph once per read, through shares %s',
  (shares) => {
    const first = level<Part>(0.25);
    let reads = 0;
    let a: Signal<Part> = input(
      (subject, setting) => {
        if (++reads > 8) throw new Error('shared leaf was repeatedly evaluated');
        return first(subject, setting);
      },
      [first],
    );
    let b: Signal<Part> = level(0.5);
    for (let i = 0; i < 30; i++) {
      const [left, right] = [a, b];
      a = peak(left, right);
      b = peak(right, left);
    }
    const signal = shares ? peak(share(a, 0, 2), share(a, 1, 2)) : a;
    const { m, frame } = rig(signal, true);
    expect(frame(50)).toBe(5);
    expect(reads).toBe(1);
    expect(m.project(60).probe(part).crawl).toBe(5);
    expect(reads).toBe(2);
    first.set(1);
    expect(m.probe(part).crawl).toBe(10);
    expect(reads).toBe(3);
  },
);

it.each(['probe', 'pull', 'atRest'] as const)(
  'clears the ambient read before waking after %s',
  (kind) => {
    const m = mix<Part, Pose>(PART, { lanes: false }) as Mixer<Part, Pose>;
    m.sync(0);
    const fresh = { id: 'fresh' };
    m.cue({
      patch: patch<Part, Pose>(
        100,
        (_phase, subject) => {
          if (subject === fresh) m.stir(false);
          return { crawl: 1 };
        },
        { writes: ['crawl'] },
      ),
      subjects: [fresh],
      freeze: 'after',
    });
    m.probe(part);
    m.sync(200);
    m.probe(part);
    let observer: unknown;
    m.onWake(() => {
      observer = reading.mix;
    });
    if (kind === 'probe') m.probe(fresh);
    else if (kind === 'pull') m.pull([fresh], { crawl: new Float64Array(1) });
    else m.atRest(fresh);
    expect(observer === null).toBe(true);
  },
);
