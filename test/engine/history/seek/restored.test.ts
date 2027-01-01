import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { Leavings } from '../../../../src/engine/history/seek/leavings.js';
import { Restored } from '../../../../src/engine/history/seek/restored.js';
import { Store } from '../../../../src/engine/history/seek/store.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { wholeRecord } from '../../../../src/engine/voice/records/record.js';
import type { MixOptions } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}

const kept = (): MixOptions => ({ history: { ms: 5000, every: 50, tape }, stepMs: 4 });
const wave = () => patch<Part, Pose>(400, (phase) => ({ x: phase }), { writes: ['x'] });
// Integrates toward 50 by explicit Euler, so its value depends on how it is stepped.
const drift = () =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += (50 - s.x) * Math.min(1, dt / 200);
    },
  });

describe('seek, many times over', () => {
  it('reads a subject no probe asked for between 20,000 seeks', () => {
    const m = mix<Part, Pose>(K, kept());
    m.cue({ patch: wave() });
    const a = { id: 'a' };
    const b = { id: 'b' };
    m.sync(0);
    m.probe(a);
    m.probe(b);
    for (const t of [16, 32, 48, 64]) {
      m.sync(t);
      m.probe(a);
    }
    for (let i = 0; i < 20000; i++) {
      m.seek(i % 2 === 0 ? 32 : 16);
      m.seek(64);
      m.probe(a);
    }
    m.seek(32);
    expect(m.probe(b).x).toBeCloseTo(32 / 400);
  });

  it('reads nothing past an earlier seek, after a later one to ahead of it', () => {
    let made = 0;
    const m = mix<Part, Pose>(K, kept());
    m.cue({
      patch: patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
        writes: ['x'],
        state: () => ({ x: ++made }),
        step: () => {},
      }),
    });
    const a = { id: 'a' };
    const b = { id: 'b' };
    let host = 0;
    for (; host <= 208; host += 16) {
      m.sync(host);
      m.probe(a);
      if (host >= 96) m.probe(b);
    }
    host -= 16;
    // Before `b` was first asked for, so the mix holds nothing for it from here.
    m.seek(48);
    for (let t = 64; t <= 208; t += 16) {
      host += 16;
      m.sync(host);
      m.probe(a);
    }
    m.seek(152);
    const before = made;
    m.probe(b);
    expect(made).toBe(before + 1);
  });

  it('holds no more after 12,000 seeks back, each to a later moment than the last', async () => {
    const m = mix<Part, Pose>(K, kept());
    for (let v = 0; v < 3; v++) m.cue({ patch: drift(), loop: true });
    const subjects = [{ id: 'a' }, { id: 'b' }];
    // Probed once and then left alone, so its record keeps the stamp of the first seek.
    const alone = { id: 'alone' };
    let host = 0;
    const frames = (n: number) => {
      for (let f = 0; f < n; f++) {
        host += 16;
        const now = m.now;
        if (now > 100) {
          m.seek(now - 48);
          m.seek(now);
        }
        m.sync(host);
        for (const s of subjects) m.probe(s);
        if (host < 100) m.probe(alone);
      }
    };
    // A weak reference keeps what it reaches until the job that made or read it ends, so the
    // frames run in turns, as a host's do.
    const heap = async () => {
      await new Promise((r) => setTimeout(r, 0));
      globalThis.gc?.();
      globalThis.gc?.();
      return process.memoryUsage().heapUsed;
    };
    // Past history's 5 s, so what it keeps has stopped growing.
    for (let i = 0; i < 4; i++) {
      frames(1000);
      await heap();
    }
    const before = await heap();
    for (let i = 0; i < 12; i++) {
      frames(1000);
      await heap();
    }
    expect((await heap()) - before).toBeLessThan(400_000);
  });

  for (const lanes of [true, false])
    it(`reads a subject left alone between seeks as one probed after each${lanes ? '' : ', without lanes'}`, () => {
      // Each seek back, the host time it plays on to, and the mix time that lands on.
      const hops: [number, number][] = [
        [96, 240],
        [160, 400],
        [48, 320],
        [208, 480],
        [200, 208],
      ];
      const a = { id: 'a' };
      const b = { id: 'b' };
      const run = (each: boolean) => {
        const m = mix<Part, Pose>(K, { ...kept(), lanes });
        m.cue({ patch: drift() });
        m.cue({ patch: wave() });
        let host = 0;
        for (; host <= 320; host += 16) {
          m.sync(host);
          m.probe(a);
          m.probe(b);
        }
        host -= 16;
        for (const [to, on] of hops) {
          m.seek(to);
          if (each) m.probe(b);
          for (let t = to + 16; t <= on; t += 16) {
            host += 16;
            m.sync(host);
            m.probe(a);
          }
          if (each) m.probe(b);
        }
        return { a: m.probe(a).x, b: m.probe(b).x };
      };
      const alone = run(false);
      const asked = run(true);
      expect(alone.b).toBe(asked.b);
      expect(alone.a).toBe(asked.a);
    });

  for (const how of ['drop', 'fade'] as const)
    for (const between of [false, true])
      it(`puts back a subject that left between two seeks back by ${how}${between ? ', read between' : ''}`, () => {
        const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 50, tape } });
        const a = { id: 'a' };
        const seen = new Map<number, number>();
        m.sync(0);
        const h = m.cue({ patch: drift() });
        for (let t = 20; t <= 500; t += 20) {
          m.sync(t);
          if (t === 300) {
            if (how === 'drop') m.drop(a);
            else h.fade({ subject: a, over: 0 });
          }
          seen.set(t, m.probe(a).x);
        }
        m.seek(400);
        if (between) m.probe(a);
        m.seek(200);
        expect(m.probe(a).x).toBe(seen.get(200));
      });
});

describe("a chain's record found again", () => {
  const store = () =>
    new Restored<object>(
      new Store(),
      (_key, held) => held,
      (live) => live,
      () => true,
    );
  const a = {};
  const b = {};

  it('is the one the store holds, not one it let go of or replaced', () => {
    const r = store();
    const x = wholeRecord(null, true, undefined);
    const y = wholeRecord(null, true, undefined);
    r.set(a, x);
    expect(r.find(a, x)).toBe(x);
    r.set(a, y);
    expect(r.find(a, x)).toBe(y);
    r.delete(a);
    expect(r.find(a, y)).toBeUndefined();
  });

  it('is looked up once a record let go of is set again, under any key', () => {
    const r = store();
    const x = wholeRecord(null, true, undefined);
    r.set(a, x);
    r.delete(a);
    r.set(b, x);
    expect(r.find(a, x)).toBeUndefined();
    expect(r.find(b, x)).toBe(x);
  });

  it('is looked up for a record another store stamped', () => {
    const r = store();
    const other = store();
    const x = wholeRecord(null, true, undefined);
    other.set(a, x);
    expect(r.find(a, x)).toBeUndefined();
  });
});

it('keeps the earlier numbered restoration across repeated seeks at the same mix time', () => {
  const own = new Store<string, ReturnType<typeof wholeRecord>>();
  own.set('a', wholeRecord(null, true, undefined));
  let restoredAt = 0;
  const records = new Restored(
    own,
    (_key, held) => held,
    (held, at) => {
      restoredAt = at.seq;
      return held;
    },
    () => true,
  );
  records.back(100, { seq: 10, strict: false }, null);
  records.back(100, { seq: 20, strict: false }, null);
  records.get('a');
  expect(restoredAt).toBe(10);
});

it('retries restoration if inspecting an unreached record throws', () => {
  const own = new Store<string, ReturnType<typeof wholeRecord>>();
  own.set('a', wholeRecord(null, false, undefined));
  let inspect = true;
  const records = new Restored(
    own,
    () => {
      if (inspect) throw new Error('target failed');
      return undefined;
    },
    (held) => held,
    () => true,
  );
  records.back(0, { seq: 1, strict: false }, null);
  expect(() => records.get('a')).toThrow('target failed');
  inspect = false;
  expect(records.get('a')).toBeUndefined();
});

it('does not keep the first rewind’s leavings after the subject is restored and dropped again', async () => {
  const records = new Restored<object>(
    new Store(),
    (_key, held) => held,
    (held) => held,
    () => true,
  );
  const subject = {};
  const rewind = () => {
    const leavings = new Leavings<object>();
    leavings.push({
      subject,
      at: 10,
      seq: 2,
      sync: true,
      held: wholeRecord(null, true, undefined),
      ramp: null,
      parted: null,
    });
    records.back(0, { seq: 1, strict: false }, leavings);
    return new WeakRef(leavings);
  };
  const discarded = rewind();
  expect(records.get(subject)).toBeDefined();
  records.delete(subject);
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    globalThis.gc?.();
  }
  expect(discarded.deref()).toBeUndefined();
  expect(records.get(subject)).toBeUndefined();
});

it('does not keep stamps for value keys after their records are deleted', () => {
  const records = new Restored<string>(
    new Store(),
    (_key, held) => held,
    (held) => held,
    () => true,
  );
  records.back(0, { seq: 1, strict: false }, null);
  const stamps = Reflect.get(records, 'at') as Store<string, unknown>;
  for (let i = 0; i < 100; i++) {
    const key = `unreached-${i}`;
    records.set(key, wholeRecord(null, false, undefined));
    expect(stamps.get(key)).toBeDefined();
    records.delete(key);
    expect(stamps.get(key)).toBeUndefined();
  }
});

describe('a subject brought back after it faded out, sought to while it was out', () => {
  const lasting = () => patch<string, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });
  const stepped = () =>
    patch<string, Pose, { n: number }>(0, (_p, _s, st) => ({ x: 1 + st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s) => {
        s.n++;
      },
    });

  for (const [name, make] of [
    ['stateless', lasting],
    ['stateful', stepped],
  ] as const)
    it.each([
      ['a time', false],
      ['a frame', true],
    ])(`reads as out of a ${name} voice, back to %s`, (_by, framed) => {
      const m = mix<string, Pose>(K, kept() as MixOptions<string>);
      const h = m.cue({ patch: make(), loop: true });
      const frames = new Map<number, number>();
      for (let t = 0; t <= 200; t += 10) {
        m.sync(t);
        frames.set(t, m.seq);
        if (t === 20) h.fade({ subject: 'a', over: 0 });
        // Read once while out, then dropped, which brings it back, and read again.
        if (t === 60) expect(m.probe('a').x).toBe(0);
        if (t === 100) m.drop('a');
        if (t >= 120) expect(m.probe('a').x).toBeGreaterThan(0);
      }
      const to = (t: number) => (framed ? { frame: frames.get(t) as number } : t);
      for (const t of [80, 40]) expect(m.project(to(t)).probe('a').x).toBe(0);
      m.seek(to(80));
      // Further back with nothing read between.
      m.seek(to(40));
      expect(m.probe('a').x).toBe(0);
    });
});

it('puts back a record that left at the seek that took it, not an earlier one', () => {
  let made = 0;
  const m = mix<string, Pose>(K, {
    history: { ms: 5000, every: 50, tape },
    stepMs: 10,
  } as MixOptions<string>);
  m.cue({
    patch: patch<string, Pose, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: ++made }),
      step: () => {},
    }),
  });
  m.sync(0);
  m.sync(100);
  m.seek(10);
  for (const t of [200, 300, 350]) {
    m.sync(t + 100);
    if (t > 200) m.probe('a');
  }
  const was = m.probe('a').x;
  m.sync(500);
  m.drop('a');
  m.sync(600);
  m.seek(m.now - 160);
  expect(m.probe('a').x).toBe(was);
});

describe('records a seek takes back that nothing asks for again', () => {
  it.each([false, true])('are let go of once history has passed them, paused %s', (paused) => {
    const m = mix<string, Pose>(K, {
      history: { ms: 50, every: 10, tape },
    } as MixOptions<string>) as Mixer<string, Pose>;
    let asked = 0;
    m.cue({
      patch: patch<string, Pose>(400, () => ({ x: 1 }), { writes: ['x'] }),
      loop: true,
      stagger: () => {
        asked++;
        return 0;
      },
    });
    let now = 0;
    const play = (n: number) => {
      for (let i = 0; i < n; i++) {
        now += 10;
        m.sync(now);
      }
    };
    play(5);
    m.probe('kept');
    if (paused) {
      m.rate = 0;
      play(5);
    }
    const went = () => {
      const records = m.cued[0]?.subjects as Restored<string>;
      return Array.from({ length: 20 }, (_, i) => `id ${i}`).filter(
        (id) => (Reflect.get(records, 'went') as Store<string, unknown>).get(id) !== undefined,
      );
    };
    for (let i = 0; i < 20; i++) {
      play(1);
      const { seq } = m;
      play(1);
      m.probe(`id ${i}`);
      play(1);
      m.drop(`id ${i}`);
      if (i === 19) m.drop('kept');
      play(1);
      // Every other one first to where it had a record, then further back, with no read between.
      if (i % 2 === 1) m.seek({ frame: m.seq - 2 });
      m.seek({ frame: seq });
      // A call of the host's cuts off the drops ahead.
      m.announce('on');
      if (i === 0) expect(went()).toEqual(['id 0']);
    }
    // Frames at one held time go a few dozen at once.
    play(paused ? 80 : 12);
    expect(went()).toEqual([]);
    const before = asked;
    expect(m.probe('kept').x).toBe(1);
    expect(asked).toBe(before);
  });
});

it.each([{}, 'a'])('reclassifies a pending record for %j on the next rewind', (subject) => {
  for (const [reaches, outlasts] of [
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ] as const) {
    const records = new Restored<object | string>(
      new Store(),
      (_key, held) => held,
      (held) => held,
      () => outlasts,
    );
    const left = new Leavings<object | string>();
    const held = wholeRecord(null, reaches, undefined);
    held.metSeq = 2;
    left.push({ subject, at: 40, seq: 4, sync: true, held, ramp: null, parted: null });
    records.back(30, { seq: 3, strict: false }, left);
    expect(records.back(10, { seq: 1, strict: false }, null)).toBe(outlasts);
    expect(records.peek(subject)).toBe(outlasts ? held : undefined);
    if (outlasts) expect(records.expire(41)).toBe(false);
    expect(records.get(subject)).toBeUndefined();
  }
});

it('releases a consumed pending value-key record without another rewind', async () => {
  const records = new Restored<string>(
    new Store(),
    (_key, held) => held,
    () => undefined,
    () => true,
  );
  const consumed = () => {
    const left = new Leavings<string>();
    const held = wholeRecord(null, true, {});
    held.metSeq = 1;
    left.push({ subject: 'a', at: 40, seq: 4, sync: true, held, ramp: null, parted: null });
    records.back(30, { seq: 3, strict: false }, left);
    records.delete('a');
    return new WeakRef(held);
  };
  const old = consumed();
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    globalThis.gc?.();
  }
  expect(old.deref()).toBeUndefined();
});

it.each([false, true])(
  'restores a pre-pause subject after its drop frame expires, with store: %s',
  (paged) => {
    const settings = {
      ms: 100,
      every: 0,
      tape,
      ...(paged ? { store: memoryStore() } : {}),
    };
    const m = mix<Part, Pose>(K, { history: settings, keyOf: (subject) => subject.id });
    const subject = { id: 'before-pause' };
    const key = {};
    let started = 0;
    m.cue({
      patch: patch<Part, Pose>(
        0,
        (_phase, _subject, st) => ({
          x: st.keep(key, () => ({ n: ++started })).n,
        }),
        { writes: ['x'] },
      ),
    });
    m.sync(0);
    m.sync(50);
    expect(m.probe(subject).x).toBe(1);
    const frame = m.seq;
    m.sync(60);
    m.rate = 0;
    m.sync(61);
    m.drop(subject);
    for (let host = 62; host <= 400; host++) m.sync(host);
    expect(m.project({ frame }).probe(subject).x).toBe(1);
    m.seek({ frame });
    expect(m.probe(subject).x).toBe(1);
    expect(started).toBe(1);
  },
);
