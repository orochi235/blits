import { readdirSync, readFileSync } from 'node:fs';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { watched } from '../src/engine/mix/debug/watch.js';
import { mix } from '../src/engine/mix/mixer.js';
import { ticker } from '../src/engine/time/transport/ticker.js';
import { transport } from '../src/engine/time/transport/transport.js';
import { bind } from '../src/engine/voice/bind.js';
import { fling, type PointerLike, type PointerTarget } from '../src/fling.js';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';
import { keys } from '../src/values/motion/patch.js';
import { type Ended, holdsEnded, membersOf } from './ended.js';
import { fakeDevice } from './gpu-device.js';

// Every member of a public object that can end says here what it does in each phase, so a member
// added to one fails until it does too. `docs/superpowers/specs/2026-12-18-lifecycle-design.md`
// has the rules these tables hold to.

const types = (file: string) => new URL(`../src/types/${file}.ts`, import.meta.url);

interface Pose {
  x: number;
  y: number;
}
type Part = { id: string };
const KIT = kit<Pose>({ x: sum(), y: sum() });
const part: Part = { id: 'a' };
const line = () =>
  keys<Part, Pose>(1000, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 100 } },
  ]);

// biome-ignore lint/suspicious/noExplicitAny: each member is called by name
type Any = any;

describe('a mix dropped from its transport', () => {
  /** What each read answers. All of them answer as the mix stood at the drop. */
  const reads: Record<string, (m: Any, h: Any) => unknown> = {
    now: (m) => m.now,
    timestamp: (m) => m.timestamp,
    seq: (m) => m.seq,
    played: (m) => m.played,
    playedSince: (m) => m.playedSince(0),
    rate: (m) => m.rate,
    ramping: (m) => m.ramping,
    gain: (m) => m.gain,
    grid: (m) => m.grid,
    live: (m) => m.live,
    inert: (m) => m.inert,
    next: (m) => [m.next(50), m.next(5000)],
    time: (m) => [10, 35, 50, 5000].map((t) => m.time(t)),
    when: (m) => [10, 35, m.now, 5000].map((t) => m.when(t)),
    probe: (m) => m.probe(part),
    pose: (m) => m.pose(),
    pull: (m) => {
      const into = { x: new Float64Array(1), y: new Float64Array(1) };
      m.pull([part], into);
      return [into.x[0], into.y[0]];
    },
    atRest: (m) => m.atRest(part),
    velocity: (m) => m.velocity(part, { tag: 'v' }),
    project: (m) => m.project(m.now).probe(part),
    voices: (m) => m.voices().length,
    describe: (m) => m.describe(),
    marks: (m) => m.marks(-1e6, 1e6),
    timing: (m, h) => m.timing(h),
    waits: (m, h) => m.waits(h),
    drain: (m) => m.drain(),
  };
  /** Calls that would change it. All of them throw, naming the drop. */
  const refused: Record<string, (m: Any) => unknown> = {
    cue: (m) => m.cue({ patch: line() }),
    blend: (m) => m.blend([{ patch: line(), at: 0 }], () => 0),
    owns: (m) => m.owns({}),
    span: (m) => m.span({ duration: 100 }),
    arc: (m) => m.arc({ enter: { patch: line() }, exit: { patch: line() } }),
    sync: (m) => m.sync(800),
    rebase: (m) => m.rebase(),
    ramp: (m) => m.ramp(1, 10),
    seek: (m) => m.seek(10),
    prepare: (m) => m.prepare(10),
    call: (m) => m.call('c', () => {}),
    mute: (m) => m.mute(),
    drop: (m) => m.drop(part),
    touch: (m) => m.touch(part),
    place: (m) => m.place(part),
    plot: (m) => m.plot([part], new Float64Array(2)),
    moved: (m) => m.moved(),
    put: (m) => m.put(part, 0),
    announce: (m) => m.announce('a'),
    book: (m) => m.book({ clock: () => 0, ahead: 100, late: 40, take: () => undefined }),
  };
  /** Members that neither read nor change what it shows, and what they do instead. */
  const others: Record<string, string> = {
    tape: "the transport's, which a seek back to before the drop still plays",
    historyMs:
      'how much history its transport keeps, which the transport may change; NaN without history',
    horizon: "how far back the transport's history reaches, which moves on; NaN without history",
    trace: 'reads a window of mix time through the transport, as `project` at another time does',
    onSeek: 'hears a seek that puts the mix back on',
    onWake: 'hears the mix wake once a seek has put it back on',
    around: 'makes a signal, which changes nothing until it is cued with',
    close: 'takes it off the list debuggers read',
  };
  /** Properties with both: read as they stood, and refused where written. */
  const written: Record<string, (m: Any) => unknown> = {
    rate: (m) => {
      m.rate = 2;
    },
    gain: (m) => {
      m.gain = 0.5;
    },
    grid: (m) => {
      m.grid = 20;
    },
    historyMs: (m) => {
      m.historyMs = 20;
    },
  };

  const stage = (history: boolean) => {
    const t: Any = transport(history ? { history: { ms: 100_000, tape } } : {});
    const m: Any = mix<Part, Pose>(KIT, { transport: t, name: 'm' });
    const other: Any = mix<Part, Pose>(KIT, { transport: t, name: 'other' });
    t.sync(0);
    const h = m.cue({ patch: line(), name: 'v', tags: ['v'] });
    t.sync(20);
    other.announce('early', { at: 200, score: 's' });
    t.ramp(2, 100);
    t.sync(50);
    return { t, m, other, h };
  };

  it('says what every member does', () => {
    const said = [reads, refused, others].flatMap((table) => Object.keys(table)).sort();
    expect(said).toEqual(membersOf(types('mix'), 'Mix'));
  });

  describe.each([false, true])('with history: %s', (history) => {
    const answers = (m: Any, h: Any) =>
      Object.fromEntries(Object.entries(reads).map(([name, read]) => [name, read(m, h)]));

    it('reads as it stood, whatever its transport does next', () => {
      const { t, m, other, h } = stage(history);
      t.drop(m);
      expect(m.marks(-1e6, 1e6).some((a: Any) => a.name === 'early')).toBe(true);
      const then = answers(m, h);
      t.ramp(3, 10);
      t.grid = 50;
      other.announce('late', { score: 's' });
      t.drop(other);
      t.sync(90);
      t.rebase();
      t.sync(700);
      t.rate = 0;
      expect(answers(m, h)).toEqual(then);
    });

    it('reads the time, rate, pose, and marks it had before the drop', () => {
      const { t, m, h } = stage(history);
      const still = [
        'now',
        'timestamp',
        'seq',
        'rate',
        'ramping',
        'grid',
        'probe',
        'timing',
        'marks',
      ];
      const pick = () => Object.fromEntries(still.map((name) => [name, reads[name]?.(m, h)]));
      const before = pick();
      t.drop(m);
      expect(pick()).toEqual(before);
    });

    it.each([...Object.entries(refused), ...Object.entries(written)])('refuses %s', (_, call) => {
      const { t, m } = stage(history);
      t.drop(m);
      expect(() => call(m)).toThrow(/was dropped from its transport/);
    });
  });
});

const settles = async (p: Promise<unknown>): Promise<unknown> => {
  const never = {};
  const got = await Promise.race([p, new Promise((r) => setTimeout(r, 5, never))]);
  return got === never ? 'waiting' : got;
};

describe('a voice handle', () => {
  const solo = (store?: Any) => {
    const m: Any = mix<Part, Pose>(KIT, {
      history: store ?? { ms: 100_000, tape },
      keyOf: (p: Part) => p.id,
    });
    m.sync(0);
    m.sync(10);
    return m;
  };
  /** A handle in each phase, and the mix it is on. */
  const phases: Record<string, () => { m: Any; h: Any }> = {
    on: () => {
      const m = solo();
      const h = m.cue({ patch: line() });
      m.sync(20);
      return { m, h };
    },
    'over, having left': () => {
      const m = solo();
      const h = m.cue({ patch: line() });
      m.sync(20);
      h.fade({ over: 0 });
      m.sync(30);
      return { m, h };
    },
    'parked by a seek': () => {
      const m = solo();
      const h = m.cue({ patch: line() });
      m.sync(20);
      m.seek(5);
      return { m, h };
    },
    'over, its cue replaced': () => {
      const m = solo();
      const h = m.cue({ patch: line() });
      m.sync(20);
      m.seek(5);
      m.touch(part);
      return { m, h };
    },
    'over, cued inside a call made again': () => {
      const m = solo();
      let h: Any;
      m.call('c', () => {
        h ??= m.cue({ patch: line() });
      });
      const first = h;
      m.sync(20);
      m.seek(5);
      return { m, h: first };
    },
  };
  const over = Object.keys(phases).filter((name) => name.startsWith('over'));

  /** What each read answers in each phase; `over` answers one way however the voice got there. */
  const reads: Record<string, { on: unknown; parked: unknown; over: unknown }> = {
    state: { on: 'live', parked: 'pending', over: 'done' },
    owner: { on: undefined, parked: undefined, over: undefined },
    weight: { on: 1, parked: 1, over: 1 },
    rate: { on: 1, parked: 1, over: 1 },
    elapsed: { on: 10, parked: Number.NaN, over: Number.NaN },
    landed: { on: false, parked: false, over: false },
    landsIn: { on: Infinity, parked: Infinity, over: Infinity },
    done: { on: 'waiting', parked: 'waiting', over: undefined },
    played: { on: 'waiting', parked: 'waiting', over: false },
    weightOf: { on: 0, parked: 0, over: 0 },
    read: { on: undefined, parked: undefined, over: undefined },
  };
  const read = (h: Any, name: string) =>
    name === 'done' || name === 'played'
      ? settles(h[name])
      : typeof h[name] === 'function'
        ? h[name](part)
        : h[name];

  /** A good call of each write, and one with a mistake in it, which throws in every phase. */
  const writes: Record<string, { good?: (h: Any) => unknown; bad: (h: Any) => unknown }> = {
    weight: {
      good: (h) => {
        h.weight = 0.5;
      },
      bad: (h) => {
        h.weight = Number.NaN;
      },
    },
    rate: {
      good: (h) => {
        h.rate = 2;
      },
      bad: (h) => {
        h.rate = Number.NaN;
      },
    },
    ramp: { good: (h) => h.ramp(2, 10), bad: (h) => h.ramp(2, -1) },
    seek: { good: (h) => h.seek(5), bad: (h) => h.seek(Number.NaN) },
    fade: { good: (h) => h.fade(), bad: (h) => h.fade({ subject: undefined }) },
    rise: { good: (h) => h.rise(), bad: (h) => h.rise({ over: -1 }) },
    // Calls only another kind of voice takes.
    to: { bad: (h) => h.to(part, 1) },
    push: { bad: (h) => h.push(part, 1) },
    set: { bad: (h) => h.set(part, 1) },
  };

  it('says what every member does', () => {
    const said = new Set([...Object.keys(reads), ...Object.keys(writes), 'id']);
    expect([...said].sort()).toEqual(membersOf(types('voice'), 'Handle'));
  });

  describe.each(Object.keys(phases))('%s', (phase) => {
    const stage = phases[phase] as () => { m: Any; h: Any };
    const answer = phase === 'on' ? 'on' : phase.startsWith('over') ? 'over' : 'parked';

    it.each(Object.keys(reads))('reads %s', async (name) => {
      expect(await read(stage().h, name)).toEqual(reads[name]?.[answer]);
    });

    it.each(Object.keys(writes))('refuses a mistake in %s', (name) => {
      const { h } = stage();
      expect(() => writes[name]?.bad(h)).toThrow(/^blits: /);
    });

    if (phase !== 'on')
      it.each(Object.keys(writes))('takes %s and changes nothing', (name) => {
        const { m, h } = stage();
        const before = [h.state, h.weight, h.rate, m.tape.undoDepth()];
        writes[name]?.good?.(h);
        expect([h.state, h.weight, h.rate, m.tape.undoDepth()]).toEqual(before);
      });
  });

  it.each(Object.keys(writes))('refuses %s once its mix is dropped, over or not', (name) => {
    const good = writes[name]?.good;
    if (good === undefined) return;
    for (const ended of [false, true]) {
      const t: Any = transport();
      const m: Any = mix<Part, Pose>(KIT, { transport: t });
      t.sync(0);
      const h = m.cue({ patch: line() });
      if (ended) h.fade({ over: 0 });
      t.sync(10);
      t.drop(m);
      expect(() => good(h)).toThrow(/was dropped from its transport/);
    }
  });

  it.each(over)('settles what a host already waits on: %s', async (phase) => {
    if (phase !== 'over, its cue replaced') return;
    const m = solo();
    const h = m.cue({ patch: line() });
    const { done, played } = h;
    m.sync(20);
    m.seek(5);
    expect(await settles(done)).toBe('waiting');
    m.touch(part);
    expect(await settles(done)).toBeUndefined();
    expect(await settles(played)).toBe(false);
  });

  it('starts over with fresh promises once the host picks its branch again', async () => {
    const m = solo();
    const h = m.cue({ patch: line() });
    m.sync(20);
    m.seek(5);
    m.touch(part);
    const ended = h.done;
    expect(h.state).toBe('done');
    m.sync(30);
    m.seek({ frame: 1 });
    const other = m.tape.branches().find((b: Any) => !b.current);
    expect(other).toBeDefined();
    m.tape.switchBranch(other.id);
    expect(h.state).toBe('pending');
    expect(h.done).not.toBe(ended);
    expect(await settles(h.done)).toBe('waiting');
    m.sync(60);
    expect(h.state).toBe('live');
    expect(await settles(h.done)).toBe('waiting');
  });

  it('predicts a parked cue only on the tape branch that contains it', () => {
    const m = solo();
    const h = m.cue({ patch: line(), start: 100 });
    m.sync(20);
    m.seek(5);
    expect(m.timing(h).shows).toBeDefined();
    m.touch(part);
    expect(m.timing(h)).toMatchObject({ state: 'never', shows: undefined });
    m.sync(30);
    m.seek({ frame: 1 });
    const original = m.tape.branches().find((branch: Any) => !branch.current);
    m.tape.switchBranch(original.id);
    expect(m.timing(h).shows).toBeDefined();
  });

  it.each([false, true])(
    'settles on a branch without the cue (matching next stamp %s)',
    async (sameStamp) => {
      const m = solo();
      m.touch(part);
      m.sync(20);
      m.seek({ frame: 1 });
      const h = m.cue({ patch: line() });
      const { done } = h;
      m.sync(30);
      m.seek({ frame: 1 });
      const other = m.tape.branches().find((b: Any) => !b.current);
      expect(other).toBeDefined();
      if (sameStamp) {
        // This tape nudges colliding branch timestamps. Present the collision only to the
        // parked-voice tracker, leaving real timestamps intact for replay.
        m.tape.idAt = () => m.tape.branches().find((b: Any) => b.current)?.id;
        const stamp = vi.spyOn(m.tape, 'timestampAt').mockReturnValue(other.timestamp);
        m.transport.parked.note(m.tape);
        stamp.mockRestore();
      }
      m.tape.switchBranch(other.id);
      if (sameStamp) {
        m.transport.parked.look(m.transport);
        delete m.tape.idAt;
      }
      expect(h.state).toBe('done');
      m.sync(40);
      expect(await settles(done)).toBeUndefined();
    },
  );

  it('keeps the rate it left at, though a ramp was under way', () => {
    const m = solo();
    const h = m.cue({ patch: line() });
    m.sync(20);
    h.ramp(3, 100);
    m.sync(40);
    h.fade({ over: 0 });
    m.sync(41);
    const left = h.rate;
    expect(left).toBeGreaterThan(1);
    expect(left).toBeLessThan(3);
    m.sync(400);
    expect(h.rate).toBe(left);
    expect(m.timing(h).rate).toBe(left);
  });
});

describe('an owner handle', () => {
  const kinds: Record<string, (m: Any) => Any> = {
    owner: (m) => m.owns({}),
    span: (m) => m.span({ duration: 500 }),
    arc: (m) => m.arc({ enter: { patch: line() }, exit: { patch: line() } }),
  };
  const phases: Record<string, (m: Any, h: Any) => void> = {
    on: (m) => m.sync(20),
    parked: (m) => {
      m.sync(20);
      m.seek(5);
    },
    'over, having left': (m, h) => {
      m.sync(20);
      h.fade({ over: 0 });
      m.sync(30);
    },
    'over, its cue replaced': (m) => {
      m.sync(20);
      m.seek(5);
      m.touch(part);
    },
  };
  const stage = (kind: string, phase: string) => {
    const m: Any = mix<Part, Pose>(KIT, {
      history: { ms: 100_000, tape },
      keyOf: (p: Part) => p.id,
    });
    m.sync(0);
    m.sync(10);
    const h = kinds[kind]?.(m);
    const child = kind === 'arc' ? undefined : m.cue({ patch: line(), owner: h });
    phases[phase]?.(m, h);
    return { m, h, child };
  };

  /** Every member these add to a handle's own, with a good call and, where one can be wrong, a bad one. */
  const own: Record<
    string,
    {
      of: string[];
      read?: (h: Any) => unknown;
      good?: (h: Any) => unknown;
      bad?: (h: Any) => unknown;
    }
  > = {
    ownerHandle: { of: ['owner', 'span', 'arc'], read: (h) => h.ownerHandle },
    result: { of: ['span'], read: (h) => h.result },
    fade: {
      of: ['owner', 'span', 'arc'],
      good: (h) => h.fade({ over: 50 }),
      bad: (h) => h.fade({ subject: part }),
    },
    release: { of: ['arc'], good: (h) => h.release() },
  };
  /** The calls every handle takes, made on an owner's. */
  const inherited: Record<string, (h: Any) => unknown> = {
    weight: (h) => {
      h.weight = 0.5;
    },
    rate: (h) => {
      h.rate = 2;
    },
    ramp: (h) => h.ramp(2, 10),
    seek: (h) => h.seek(5),
    rise: (h) => h.rise(),
  };

  it('says what every member does', () => {
    const declared = [
      ...membersOf(types('voice'), 'OwnerHandle'),
      ...membersOf(types('voice'), 'SpanHandle'),
      ...membersOf(types('arc'), 'ArcHandle'),
    ];
    expect(Object.keys(own).sort()).toEqual([...new Set(declared)].sort());
  });

  describe.each(Object.keys(kinds))('%s', (kind) => {
    const mine = Object.entries(own).filter(([, member]) => member.of.includes(kind));
    describe.each(Object.keys(phases))('%s', (phase) => {
      for (const [name, member] of mine) {
        if (member.read !== undefined)
          it(`reads ${name}`, () => {
            expect(member.read?.(stage(kind, phase).h)).toBeDefined();
          });
        if (member.bad !== undefined)
          it(`refuses a mistake in ${name}`, () => {
            const { h } = stage(kind, phase);
            expect(() => member.bad?.(h)).toThrow(/^blits: /);
          });
      }
      const calls = {
        ...Object.fromEntries(mine.flatMap(([n, m]) => (m.good ? [[n, m.good]] : []))),
        ...inherited,
      };
      if (phase !== 'on')
        it.each(Object.entries(calls))('takes %s and changes nothing', (_, call) => {
          const { m, h } = stage(kind, phase);
          const seen = () => [h.state, h.weight, h.rate, m.tape.undoDepth(), m.voices().length];
          const before = seen();
          (call as (h: Any) => unknown)(h);
          expect(seen()).toEqual(before);
        });
    });
  });

  it.each(['owner', 'span'])('takes its children with it, and settles them: %s', async (kind) => {
    const { m, h, child } = stage(kind, 'over, having left');
    m.sync(40);
    expect(child.state).toBe('done');
    expect(await settles(child.done)).toBeUndefined();
    expect(() => m.cue({ patch: line(), owner: h })).toThrow(/^blits: /);
  });

  it('keeps the result its last fit gave once the span has left', () => {
    const on = stage('span', 'on');
    const result = on.h.result;
    on.h.fade({ over: 0 });
    on.m.sync(40);
    expect(on.h.result).toEqual(result);
  });
});

// Nothing ends a transport: dropping its last mix leaves a clock that still runs, and takes another.
describe('a transport whose mixes are all dropped', () => {
  const stage = () => {
    const t: Any = transport({ history: { ms: 100_000, tape } });
    const m: Any = mix<Part, Pose>(KIT, { transport: t });
    t.sync(0);
    m.cue({ patch: line(), name: 'v' });
    t.sync(50);
    t.drop(m);
    return { t, m };
  };
  const reads: Record<string, [read: (t: Any, m: Any) => unknown, value: unknown]> = {
    rate: [(t) => t.rate, 1],
    ramping: [(t) => t.ramping, null],
    grid: [(t) => t.grid, 0],
    now: [(t) => t.now, 50],
    timestamp: [(t) => t.timestamp, 50],
    time: [(t) => t.time(70), 70],
    when: [(t) => t.when(70), 70],
    seq: [(t) => typeof t.seq, 'number'],
    horizon: [(t) => t.horizon <= 0, true],
    tape: [(t) => t.tape.undoDepth() > 0, true],
    history: [(t) => t.history.ms, 100_000],
    historyMs: [(t) => t.historyMs, 100_000],
    marks: [(t) => t.marks(-1e6, 1e6), []],
    has: [(t, m) => t.has(m), false],
    live: [(t) => t.live, false],
    next: [(t) => typeof t.next(60), 'number'],
    inert: [(t) => typeof t.inert, 'boolean'],
    project: [(t, m) => t.project(20).of(m).probe(part).x, 2],
  };
  const calls: Record<string, (t: Any, m: Any) => void> = {
    sync: (t) => {
      t.sync(80);
      expect(t.now).toBe(80);
    },
    rebase: (t) => {
      t.rebase();
      t.sync(500);
      expect(t.now).toBe(50);
    },
    ramp: (t) => {
      t.ramp(2, 10);
      expect(t.ramping).toMatchObject({ to: 2 });
    },
    seek: (t, m) => {
      t.seek(20);
      expect(t.now).toBe(20);
      expect(t.has(m)).toBe(true);
      expect(m.probe(part).x).toBe(2);
    },
    prepare: (t) => {
      expect(t.prepare(20)).toBeInstanceOf(Promise);
    },
    announce: (t) => {
      t.announce('late', { score: 's' });
      expect(t.marks(-1e6, 1e6)).toHaveLength(1);
    },
    onWake: (t) => {
      let woke = 0;
      t.sync(60);
      t.onWake(() => woke++);
      t.rate = 2;
      expect(woke).toBe(1);
    },
    onSeek: (t) => {
      let at = Number.NaN;
      t.onSeek((s: Any) => {
        at = s.at;
      });
      t.seek(20);
      expect(at).toBe(20);
    },
    drop: (t, m) => {
      expect(() => t.drop(m)).not.toThrow();
      expect(t.has(m)).toBe(false);
    },
  };

  it('says what every member does', () => {
    expect([...Object.keys(reads), ...Object.keys(calls)].sort()).toEqual(
      membersOf(types('transport'), 'Transport'),
    );
  });
  it.each(Object.entries(reads))('reads %s', (_, [read, value]) => {
    const { t, m } = stage();
    expect(read(t, m)).toEqual(value);
  });
  it.each(Object.entries(calls))('takes %s', (_, call) => {
    const { t, m } = stage();
    call(t, m);
  });
  it('takes a new mix', () => {
    const { t } = stage();
    const m: Any = mix<Part, Pose>(KIT, { transport: t });
    m.cue({ patch: line() });
    t.sync(60);
    t.sync(70);
    expect(t.has(m)).toBe(true);
    expect(m.probe(part).x).toBeGreaterThan(0);
  });
});

// What a host ends itself refuses the calls that would start something, and ending it again does
// nothing. `quiet` members do nothing once it has ended, `answers` still answer.
describe('what a host ended itself', () => {
  const synced = () => {
    const m: Any = mix<Part, Pose>(KIT, { history: { ms: 1000, tape }, name: 'm' });
    m.sync(0);
    return m;
  };
  const entryOf = (m: Any): Any => [...watched().entries()].find((e: Any) => e.mix === m);

  const things: Record<string, Ended> = {
    'a closed ticker': {
      members: () => membersOf(types('ticker'), 'Ticker'),
      make: () => {
        const t = ticker({ raf: () => 1, caf: () => {}, now: () => 5 });
        t.close();
        return t;
      },
      refuses: {
        add: (t) => t.add(synced()),
        after: (t) => t.after(() => {}),
        hold: (t) => t.hold(),
      },
      quiet: { close: (t) => t.close(), stop: (t) => t.stop(), wake: (t) => t.wake() },
      answers: { now: (t) => t.now() },
    },
    'the entry of a closed mix, dropped where it stood': {
      members: () => membersOf(types('watch'), 'Watched'),
      make: () => {
        const t: Any = transport({ history: { ms: 1000, tape } });
        const m: Any = mix<Part, Pose>(KIT, { transport: t, grid: 20 });
        const entry = entryOf(m);
        t.sync(0);
        m.cue({ patch: line(), subjects: [part], name: 'v' });
        t.sync(50);
        t.drop(m);
        m.close();
        t.sync(90);
        return entry;
      },
      refuses: { watch: (e) => e.watch(() => {}), hold: (e) => e.hold() },
      answers: {
        id: (e) => e.id,
        release: (e) => e.release,
        name: (e) => String(e.name),
        mix: (e) => e.mix.now,
        history: (e) => e.history.ms,
        reach: (e) => e.reach,
        sampled: (e) => e.sampled,
        sampledAt: (e) => [30, 50, 90].map((at) => e.sampledAt(at)),
        axes: (e) => String(e.axes),
        channels: (e) => e.channels,
        kinds: (e) => e.kinds.length,
        voice: (e) => e.voice(e.mix.voices()[0]).name,
        label: (e) => e.label(part),
        subjects: (e) => e.subjects(),
        knows: (e) => e.knows(part),
        marks: (e) => e.marks(0, 100).map((k: Any) => k.mark),
        read: (e) => e.read(part),
        held: (e) => e.held,
        canPlay: (e) => e.canPlay,
        canHold: (e) => e.canHold,
        canSetGrid: (e) => e.canSetGrid,
      },
    },
    'a freed hold': {
      members: () => membersOf(types('watch'), 'Hold'),
      make: () => {
        const hold = entryOf(synced()).hold();
        hold.free();
        return hold;
      },
      refuses: {
        rate: (h) => {
          h.rate = 1;
        },
        grid: (h) => {
          h.grid = 10;
        },
        seek: (h) => h.seek(0),
        setGrid: (h) => h.setGrid?.(10),
        step: (h) => h.step(10),
      },
      quiet: { free: (h) => h.free() },
      answers: {
        mixes: (h) => h.mixes.length,
        now: (h) => h.now,
        reach: (h) => h.reach,
        canStep: (h) => [0, 10].map((ms) => h.canStep(ms)),
        canSetGrid: (h) => h.canSetGrid(h.mixes[0]),
      },
    },
    'a canceled booker': {
      members: () => membersOf(types('place'), 'Booker'),
      make: () => {
        const b = synced().book({ clock: () => 0, ahead: 100, late: 40, take: () => undefined });
        b.cancel();
        return b;
      },
      quiet: { cancel: (b) => b.cancel() },
      answers: { at: (b) => b.at(10) },
    },
    'a dropped binding': {
      members: () => membersOf(new URL('../src/engine/voice/bind.ts', import.meta.url), 'Binding'),
      make: () => {
        const bound = bind<Part, Pose>(synced(), part);
        bound.drop();
        return bound;
      },
      refuses: { cue: (b) => b.cue({ patch: line() }) },
      quiet: { drop: (b) => b.drop() },
    },
    // It answers null, as it does once its device is lost, which the host did not do.
    'a closed gpu side': {
      members: () => membersOf(new URL('../src/gpu/side.ts', import.meta.url), 'GpuSide'),
      make: () => {
        const m: Any = mix<Part, Pose>(KIT, { engine: gpu({ device: fakeDevice().device }) });
        const side = gpuOf(m);
        m.sync(0);
        side.subjects([part], () => ({}));
        m.close();
        return side;
      },
      quiet: { close: (g) => g.close(), subjects: (g) => g.subjects([part], () => ({})) },
      answers: {
        channel: (g) => g.channel('x'),
        read: (g) => g.read('x'),
        ready: (g) => g.ready,
        reasons: (g) => g.reasons(),
      },
    },
  };

  for (const [name, thing] of Object.entries(things)) holdsEnded(name, thing);

  it('reads null from a closed gpu side, and takes no list', async () => {
    const side = things['a closed gpu side']?.make();
    side.subjects([part], () => ({}));
    expect(side.channel('x')).toBeNull();
    expect(await side.read('x')).toBeNull();
    expect(side.reasons()).toEqual([]);
  });

  it('refuses to watch or hold a closed mix, which still reads and plays', () => {
    const m = synced();
    const entry = entryOf(m);
    m.close();
    expect(() => entry.watch(() => {})).toThrow(/closed/);
    expect(() => entry.hold()).toThrow(/closed/);
    expect(entry.read(part)).toEqual({ x: 0, y: 0 });
    m.cue({ patch: line() });
    m.sync(100);
    expect(m.probe(part).x).toBe(10);
  });

  it('takes a release of an arc that has left, and refuses one of a voice that is no arc', () => {
    const m = synced();
    const arc = m.arc({ enter: { patch: line() }, exit: { patch: line() } });
    arc.fade({ over: 0 });
    m.sync(10);
    expect(arc.state).toBe('done');
    expect(() => arc.release()).not.toThrow();
    const plain = m.cue({ patch: line() });
    plain.fade({ over: 0 });
    m.sync(20);
    expect(plain.state).toBe('done');
    expect(() => plain.release()).toThrow(/no arc/);
  });
});

describe('the voices a transport holds parked', () => {
  const parkOne = () => {
    const t: Any = transport({ history: { ms: 10_000, tape } });
    const m: Any = mix<Part, Pose>(KIT, { transport: t });
    const stays: Any = mix<Part, Pose>(KIT, { transport: t });
    t.sync(0);
    t.sync(100);
    const h = m.cue({ patch: line(), subjects: [part] });
    t.sync(200);
    t.seek(50);
    expect(h.state).toBe('pending');
    expect(t.parked.voices.size).toBe(1);
    return { t, m, stays, h };
  };

  it('lets go of one as the mix plays past its cue', () => {
    const { t, h } = parkOne();
    t.sync(300);
    expect(h.state).toBe('live');
    expect(t.parked.voices.size).toBe(0);
  });

  it.each([
    ['its mix is dropped', (s: Any) => s.t.drop(s.m)],
    ['another mix takes a call', (s: Any) => s.stays.cue({ patch: line() })],
  ])('lets go of one where %s, and settles it', async (_, call) => {
    const s = parkOne();
    call(s);
    expect(s.t.parked.voices.size).toBe(0);
    expect(s.h.state).toBe('done');
    expect(await s.h.played).toBe(false);
  });
});

describe('a voice cued paused past its end', () => {
  it('completes at the next sync', async () => {
    const m = mix<Part, Pose>(KIT);
    m.sync(0);
    const h = m.cue({ patch: line(), subjects: [part], rate: 0, seek: 1500 });
    m.sync(16);
    expect(h.state).not.toBe('live');
    expect(await h.played).toBe(true);
  });
});

describe('a voice a handle puts past its passes', () => {
  const starts = {
    forward: { seek: 1500, way: 1 },
    back: { seek: -500, way: -1 },
  } as const;
  const ways: Record<string, (h: Any, way: number) => void> = {
    'ramped on from rest': (h, way) => h.ramp(way, 100),
    'ramped to a stop': (h, way) => {
      h.rate = way;
      h.ramp(0, 100);
    },
    'given a rate': (h, way) => {
      h.rate = way;
    },
  };
  for (const [side, { seek, way }] of Object.entries(starts))
    for (const [how, act] of Object.entries(ways))
      it(`${side}, ${how}, ends at the next sync, and again after a seek back`, () => {
        for (const freeze of [undefined, 'both'] as const)
          for (const looped of [false, true]) {
            const m = mix<Part, Pose>(KIT, { history: { ms: 5000, every: 0, tape } });
            m.sync(0);
            const h = m.cue({
              patch: line(),
              subjects: [part],
              rate: way,
              ...(freeze === undefined ? {} : { freeze }),
              ...(looped ? { loop: 2, stagger: () => 20 } : {}),
            });
            h.rate = 0;
            m.sync(16);
            const frame = (m as Any).seq as number;
            m.sync(24);
            h.seek(looped && way > 0 ? seek + 1000 : seek);
            act(h, way);
            m.sync(32);
            const ended = freeze === undefined ? 'done' : 'frozen';
            expect(h.state).toBe(ended);
            m.seek({ frame });
            expect(h.state).toBe('live');
            m.sync(64);
            expect(h.state).toBe(ended);
          }
      });
});

describe('a cue its mix refuses', () => {
  it("leaves another mix's motion and the gpu side as they were", () => {
    const patch = tween<Part, Pose>('x', { from: 350, to: 10, ms: 100, ease: 'linear' });
    const plays = mix<Part, Pose>(KIT);
    plays.cue({ patch, subjects: [part] });
    let fail = false;
    const refuses: Any = mix<Part, Pose>(KIT, {
      reduce: () => {
        if (fail) throw new Error('reduce failed');
        return false;
      },
    });
    const staged: unknown[] = [];
    refuses.delayed = (v: unknown) => staged.push(v);
    refuses.sync(0);
    fail = true;
    expect(() => refuses.cue({ patch, subjects: [part], stagger: () => 10 })).toThrow(
      'reduce failed',
    );
    expect(staged).toEqual([]);
    plays.sync(0);
    plays.sync(50);
    expect(plays.probe(part).x).toBeCloseTo(180, 9);
  });
});

describe('where a phase is set', () => {
  const src = new URL('../src/', import.meta.url);
  const setting = (rule: RegExp) =>
    readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((path) => path.endsWith('.ts') && rule.test(readFileSync(new URL(path, src), 'utf8')))
      .sort();

  it('ends, parks, and brings back a voice in one module', () => {
    expect(setting(/\.state = 'done'|\.parked = (?:true|false)|\.park\(\)|\.lapse\(\)/)).toEqual([
      'engine/voice/phase.ts',
    ]);
  });

  it('stops and starts a mix clock in one class', () => {
    expect(setting(/\.clock = this\.transport/)).toEqual(['engine/mix/mixer.ts']);
  });
});

describe('a role probe', () => {
  /** A channel whose copy callback writes the mix's gain once armed, which a read refuses. */
  const writing = () => {
    const box: { m?: Any; armed: boolean } = { armed: false };
    const copy = (v: number) => {
      if (box.armed) box.m.gain = 0.5;
      return v;
    };
    box.m = mix<Part, Pose>(kit<Pose>({ x: { ...sum(), rest: 0, copy } as Any, y: sum() }), {
      name: 'writing',
    });
    return box;
  };

  it.each([
    ['before the first sync', (_m: Any) => {}],
    ['with no role voices', (m: Any) => m.sync(0)],
  ])('%s reads the rest pose inside a read', (_, start) => {
    const box = writing();
    start(box.m);
    box.armed = true;
    expect(() => box.m.probe(part, undefined, { role: 'r' })).toThrow('cannot set the gain');
    expect(box.m.gain).toBe(1);
  });

  it('sees a member cued since, where a sibling was dropped this frame', () => {
    const t: Any = transport({ history: { ms: 100_000, tape } });
    const m = mix<Part, Pose>(KIT, { transport: t, name: 'a' });
    const sibling = mix<Part, Pose>(KIT, { transport: t, name: 'b' });
    m.cue({ patch: line(), subjects: [part], role: 'r' });
    t.sync(0);
    t.sync(500);
    m.probe(part);
    m.cue({ patch: line(), subjects: [part], role: 'r' });
    t.drop(sibling);
    const weights = new Map<number, number>();
    m.probe(part, undefined, { role: 'r', roleWeights: weights });
    expect(weights.size).toBe(2);
  });
});

describe('a drag', () => {
  let pointers = 0;
  /** An element that holds one capture, and fires the events a test gives it. */
  const element = () => {
    const fns = new Map<string, (e: PointerLike) => void>();
    const box = { captured: undefined as number | undefined };
    // Its own, as a pointer one test leaves down is captured still in the next.
    const pointerId = ++pointers;
    const target: PointerTarget = {
      addEventListener: (type, fn) => fns.set(type, fn),
      removeEventListener: (type) => fns.delete(type),
      setPointerCapture: (id) => {
        box.captured = id;
      },
      hasPointerCapture: (id) => box.captured === id,
      releasePointerCapture: () => {
        box.captured = undefined;
      },
    };
    const fire = (type: string, timeStamp: number, clientY: number) =>
      fns.get(type)?.({ pointerId, clientX: 0, clientY, timeStamp });
    return { target, fire, box };
  };
  const playing = <P>(patch: P) => {
    const m = mix<Part, Pose>(KIT);
    m.cue({ patch: patch as Any });
    m.sync(0);
    m.probe(part);
    return { m, patch, ...element() };
  };

  const ends: Record<
    string,
    (fire: (type: string, t: number, y: number) => void, off: () => void) => void
  > = {
    'a release': (fire) => fire('pointerup', 100, 150),
    'a cancel': (fire) => fire('pointercancel', 100, 150),
    'a lost capture': (fire) => fire('lostpointercapture', 100, 150),
    'a teardown': (_, off) => off(),
  };

  it.each(Object.entries(ends))('heads a spring home after %s', (_, end) => {
    const { m, patch, target, fire, box } = playing(spring<Part, Pose>('y', { to: 0 }));
    const off = fling(target, patch, part, { home: 0 });
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, 150);
    m.sync(100);
    expect(m.probe(part).y).toBe(150);
    end(fire, off);
    expect(box.captured).toBeUndefined();
    m.sync(10_000);
    expect(m.probe(part).y).toBeCloseTo(0, 6);
  });

  it.each(Object.entries(ends))('leaves a subject dropped before %s forgotten', (_, end) => {
    const { m, patch, target, fire, box } = playing(glide<Part, Pose>('y', { from: 5 }));
    const off = fling(target, patch, part);
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, 40);
    m.sync(20);
    m.drop(part);
    fire('pointermove', 50, 150);
    end(fire, off);
    expect(box.captured).toBeUndefined();
    m.sync(200);
    expect(m.probe(part).y).toBe(5);
  });

  it('leaves a subject dropped by a press wake forgotten', () => {
    const { m, patch, target, fire } = playing(glide<Part, Pose>('y', { from: 5 }));
    const off = fling(target, patch, part);
    const set = vi.spyOn(patch, 'set');
    m.onWake(() => m.drop(part));
    fire('pointerdown', 0, 0);
    expect(patch.read(part)).toBeUndefined();
    expect(set).not.toHaveBeenCalled();
    set.mockRestore();
    off();
  });

  it.each(Object.entries(ends))(
    'leaves a spring dropped by a wake during %s forgotten',
    (_, end) => {
      const { m, patch, target, fire } = playing(spring<Part, Pose>('y', { to: 0 }));
      const off = fling(target, patch, part, { home: 0 });
      fire('pointerdown', 0, 0);
      fire('pointermove', 16, 150);
      m.sync(100);
      expect(m.probe(part).y).toBe(150);
      const push = vi.spyOn(patch, 'push');
      m.onWake(() => m.drop(part));
      end(fire, off);
      expect(patch.read(part)).toBeUndefined();
      expect(push).not.toHaveBeenCalled();
      push.mockRestore();
      off();
    },
  );

  it('ends where its press wakes a host that tears it down', () => {
    const { m, patch, target, fire, box } = playing(glide<Part, Pose>('y', { from: 0 }));
    const off = fling(target, patch, part);
    expect(m.inert).toBe(true);
    let woken = 0;
    m.onWake(() => {
      woken++;
      off();
    });
    fire('pointerdown', 0, 0);
    expect(woken).toBe(1);
    expect(box.captured).toBeUndefined();
  });

  it('ends a stale press when its recovery wakes a host that tears down the fling', () => {
    const { m, patch, target, fire } = playing(spring<Part, Pose>('y', { to: 0 }));
    delete target.setPointerCapture;
    const off = fling(target, patch, part, { home: 0 });
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, 150);
    m.sync(100);
    expect(m.probe(part).y).toBe(150);
    m.onWake(off);
    fire('pointerdown', 100, 150);
    m.sync(10_000);
    expect(m.probe(part).y).toBeCloseTo(0, 6);
  });

  it('springs back from past an edge where reading the bounds throws at the release', () => {
    let ready = true;
    const bounds = (): [number, number] => {
      if (!ready) throw new Error('layout unavailable');
      return [0, 100];
    };
    const { m, patch, target, fire, box } = playing(glide<Part, Pose>('y', { from: 50, bounds }));
    fling(target, patch, part);
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, 200);
    m.sync(20);
    expect(m.probe(part).y).toBeGreaterThan(100);
    ready = false;
    expect(() => fire('pointerup', 30, 200)).toThrow('layout unavailable');
    ready = true;
    expect(box.captured).toBeUndefined();
    m.sync(10_000);
    expect(m.probe(part).y).toBeCloseTo(100, 6);
  });

  /** A glide caught at `from` in `bounds`, whose edges a test moves while the pointer is held. */
  const resizable = (from: number, edges: [number, number], give?: number) => {
    const box: { edges: [number, number] | undefined } = { edges };
    const p = playing(
      glide<Part, Pose>('y', { from, bounds: () => box.edges as [number, number], settle: 0 }),
    );
    fling(p.target, p.patch, part, { give });
    const y = (t: number) => {
      p.m.sync(t);
      return p.m.probe(part).y;
    };
    return { ...p, y, resize: (to: [number, number] | undefined) => (box.edges = to) };
  };

  it.each<[string, [number, number], number]>([
    ['widen past the subject', [0, 1300], 1065],
    ['widen short of it', [0, 1030], 1060],
    ['shrink within its reach', [0, 980], 1060],
  ])('stays where it is held as the edges %s', (_, to, outward) => {
    const { fire, y, resize } = resizable(1060, [0, 1000]);
    fire('pointerdown', 0, 0);
    resize(to);
    fire('pointermove', 16, 0);
    expect(y(20)).toBe(1060);
    fire('pointermove', 32, 5);
    expect(y(40)).toBe(outward);
    fire('pointermove', 48, -5);
    expect(y(60)).toBe(1055);
  });

  it('comes within reach of an edge that shrinks past it, and follows the drag in from there', () => {
    const { fire, y, resize } = resizable(1000, [0, 1000]);
    fire('pointerdown', 0, 0);
    resize([0, 600]);
    fire('pointermove', 16, 0);
    const held = y(20);
    expect(held).toBeGreaterThan(700);
    expect(held).toBeLessThan(720);
    resize([0, 500]);
    fire('pointermove', 32, 0);
    expect(y(40)).toBeCloseTo(held - 100, 9);
    fire('pointermove', 48, -10);
    expect(y(60)).toBeCloseTo(held - 110, 9);
  });

  it('flings at the speed of the pointer, not of an edge that shrank', () => {
    const { m, patch, fire, resize } = resizable(100, [0, 100], 0);
    fire('pointerdown', 0, 0);
    fire('pointermove', 10, 10);
    resize([0, 50]);
    fire('pointermove', 20, 10);
    fire('pointerup', 30, 20);
    m.sync(30);
    expect(m.probe(part).y).toBe(50);
    expect(patch.read(part)?.velocity).toBe(0);
  });

  it('keeps a drag past one hard edge as the other moves', () => {
    const { fire, y, resize } = resizable(0, [0, 100], 0);
    fire('pointerdown', 0, 0);
    fire('pointermove', 16, -50);
    resize([0, 200]);
    fire('pointermove', 32, -20);
    expect(y(40)).toBe(0);
    fire('pointermove', 48, 5);
    expect(y(60)).toBe(5);
  });

  it('keeps a subject caught out past reach there as the edge moves in', () => {
    const { fire, y, resize } = resizable(1200, [0, 1000]);
    fire('pointerdown', 0, 0);
    resize([0, 990]);
    fire('pointermove', 16, 0);
    expect(y(20)).toBe(1200);
    fire('pointermove', 32, -250);
    expect(y(40)).toBe(950);
  });
});

describe("a subject whose number a shared motion patch gave up, still played by another's voice", () => {
  type Dot = { start: number };
  /** Plays `a` and `b`, has `leave` take `a` out through the patch's owner, then brings in `c`. */
  const play = (
    lanes: boolean,
    named: boolean,
    leave: (m: Any, patch: Any, a: Dot) => () => void,
  ) => {
    const patch: Any = tween<Dot, Pose>('x', {
      from: (s) => s.start,
      to: (s) => s.start + 1,
      ms: 1000,
      ease: 'linear',
    });
    const m: Any = mix<Dot, Pose>(KIT, { lanes });
    const [a, b, c] = [{ start: 10 }, { start: 50 }, { start: 100 }];
    m.sync(0);
    if (named) for (const s of [a, b, c]) m.cue({ patch, subjects: [s] });
    else m.cue({ patch });
    const go = leave(m, patch, a);
    const read = (...of: Dot[]) => of.map((s) => m.probe(s).x);
    const shown: number[][] = [];
    for (const at of [0, 100]) {
      m.sync(at);
      shown.push(read(a, b));
    }
    patch.to(a, 30);
    m.sync(200);
    shown.push(read(a, b));
    m.sync(300);
    // Fills the lanes with `a` still on its old run.
    shown.push(read(b));
    go();
    shown.push(read(c, a, b));
    m.sync(400);
    const fresh = read(a, b, c);
    shown.push(fresh);
    patch.to(a, 200);
    for (const at of [900, 2500]) {
      m.sync(at);
      shown.push(read(a, b, c));
    }
    return { shown, fresh };
  };
  /**
   * How `a` is taken out, where it is at 400, and how many voices of the mix play it once a retarget
   * has come.
   */
  const leaves: [string, number, number, (m: Any, patch: Any, a: Dot) => () => void][] = [
    [
      'goes on with its run after a fade of the voice cued last',
      // The voice cued first still plays it, 300 ms into the retarget to 30 made at 10.1.
      10.1 + 0.3 * (30 - 10.1),
      // The retarget brings the subject back into the voice it faded out of.
      2,
      (m, patch, a) => {
        const h = m.cue({ patch, subjects: [a] });
        return () => h.fade({ subject: a, over: 0 });
      },
    ],
    [
      'goes on with its run after a drop from the mix that cued last',
      10.1 + 0.3 * (30 - 10.1),
      1,
      (_, patch, a) => {
        const other: Any = mix<Dot, Pose>(KIT);
        other.sync(0);
        other.cue({ patch });
        return () => other.drop(a);
      },
    ],
  ];

  describe.each(leaves)('%s', (_, at400, playing, leave) => {
    it.each([
      ['over every subject', false],
      ['of one subject each', true],
    ])('and takes retargets, for voices %s', (_, named) => {
      const { shown, fresh } = play(true, named, leave);
      expect(shown).toEqual(play(false, named, leave).shown);
      expect(fresh[0]).toBeCloseTo(at400);
      expect(fresh[2]).toBeCloseTo(100.4);
      expect(shown.at(-1)?.[0]).toBe(200 * playing);
    });
  });
});

describe('when a mix on a grid next samples a new time', () => {
  const stage = (opts: Any = {}) => {
    const m: Any = mix<Part, Pose>(KIT, { grid: 100, history: { ms: 10_000, tape }, ...opts });
    m.cue({ patch: line(), loop: true });
    m.sync(0);
    return m;
  };
  /** A mix at time 250 of its clock and the host's, run back from there. */
  const back = () => {
    const m = stage();
    m.sync(250);
    m.rate = -1;
    return m;
  };
  const cases: Record<string, [next: () => number, at: number]> = {
    'playing forward: the next cell': [() => stage().next(30), 100],
    'run back: the start of its cell': [() => back().next(250), 300],
    'run back, asked ahead of the last sync': [() => back().next(320), 400],
    'run back, at the start of a cell': [
      () => {
        const m = back();
        m.sync(300);
        return m.next(300);
      },
      300,
    ],
    'run back to where history begins: never': [
      () => {
        const m = back();
        m.sync(600);
        return m.next(600);
      },
      Infinity,
    ],
    'run back over a setting: where it was made': [
      () => {
        const m = stage();
        m.sync(150);
        m.grid = 1000;
        m.sync(250);
        m.rate = -1;
        return m.next(250);
      },
      350,
    ],
    'run back over a setting held over the tape': [
      () => {
        const m = stage();
        m.sync(400);
        m.grid = 50;
        m.sync(500);
        m.seek(230);
        m.grid = 1000;
        m.sync(550);
        m.rate = -1;
        return m.next(550);
      },
      600,
    ],
    'paused: never': [
      () => {
        const m = stage();
        m.sync(150);
        m.rate = 0;
        return m.next(150);
      },
      Infinity,
    ],
    'easing to a stop short of the next cell, then back': [
      () => {
        const m = stage();
        m.sync(110);
        m.ramp(-1, 80);
        return m.next(110);
      },
      // It turns at 150, reads 110 again at 190, and runs back from there at full speed.
      200,
    ],
    'asked of a time before a pause: past the pause': [
      () => {
        const m = stage();
        m.sync(150);
        m.rate = 0;
        m.sync(450);
        m.rate = 1;
        m.sync(460);
        return m.next(140);
      },
      500,
    ],
    'asked of a time before the grid was turned off: where it was': [
      () => {
        const m = stage();
        m.sync(150);
        m.grid = 0;
        m.sync(175);
        return m.next(125);
      },
      150,
    ],
    "asked of a time before its transport's grid changed: where it did": [
      () => {
        const t: Any = transport({ history: { ms: 10_000, tape } });
        t.grid = 100;
        const m: Any = mix<Part, Pose>(KIT, { transport: t });
        t.sync(0);
        t.sync(150);
        t.grid = 40;
        t.sync(175);
        expect(t.next(125)).toBe(m.next(125));
        return m.next(125);
      },
      150,
    ],
  };
  it.each(Object.entries(cases))('%s', (_, [next, at]) => {
    expect(next()).toBeCloseTo(at, 6);
  });
});

describe('a muted voice', () => {
  /** Each state a voice can be in, by what puts it there. It is cued at 100 for 1000 ms. */
  const states: Record<
    string,
    (s: { t: Any; m: Any; h: Any; o: Any; go: (to: number) => void }) => void
  > = {
    'not yet started': ({ go }) => go(50),
    live: ({ go }) => go(500),
    'run backward': ({ h, go }) => {
      go(500);
      h.rate = -1;
      go(700);
    },
    'sought back': ({ t, go }) => {
      go(800);
      t.seek(400);
    },
    'sought back, then forward': ({ t, go }) => {
      go(800);
      t.seek(300);
      t.seek(700);
    },
    'sought back, then replayed': ({ t, go }) => {
      go(800);
      t.seek(300);
      go(600);
    },
    'sought by its handle': ({ h, go }) => {
      go(300);
      h.seek(700);
      go(340);
    },
    paused: ({ t, go }) => {
      go(400);
      t.rate = 0;
      go(600);
      t.sync(600);
    },
    'at rate 0, then sought back': ({ t, h, go }) => {
      go(400);
      h.rate = 0;
      go(600);
      t.seek(300);
    },
    fading: ({ h, go }) => {
      go(400);
      h.fade({ over: 400 });
      go(600);
    },
    finished: ({ go }) => go(1400),
    'finished, then sought back': ({ t, go }) => {
      go(1400);
      t.seek(800);
    },
    'parked, by a seek before its cue, then replayed': ({ t, go }) => {
      go(800);
      t.seek(0);
      go(500);
    },
    'under an owner that stops, turns back, and speeds up': ({ o, go }) => {
      go(500);
      o.rate = 0;
      go(600);
      o.rate = -1;
      go(700);
      o.rate = 3;
      go(800);
    },
    'under an owner turned back, then sought': ({ t, o, go }) => {
      go(500);
      o.rate = -1;
      go(700);
      t.seek(600);
    },
    'in a dropped mix': ({ t, m, go }) => {
      go(500);
      t.drop(m);
    },
  };

  const run = (state: string, voice: 'aloud' | 'muted' | 'absent') => {
    const t: Any = transport({ history: { ms: 100_000, tape } });
    const m: Any = mix<Part, Pose>(KIT, { transport: t });
    t.sync(0);
    m.cue({ patch: line(), loop: true, weight: 0.5 });
    const o = m.owns({ weight: 0.5 });
    const cue = { patch: line(), start: 100, owner: o };
    const h = voice === 'absent' ? null : m.cue({ ...cue, muted: voice === 'muted' });
    let at = 0;
    const go = (to: number) => {
      // A seek moved the clock back, and frames go on from there.
      at = Math.min(at, m.now);
      for (; at <= to; at += 20) {
        t.sync(at);
        m.probe(part);
      }
      at = to;
    };
    const stub = { rate: 1, seek: () => {}, fade: () => {} };
    states[state]?.({ t, m, h: h ?? stub, o, go });
    const now = m.now;
    // A dropped mix is read at the time it stopped, and no other.
    const by = state === 'in a dropped mix' ? 0 : 60;
    return {
      pose: m.probe(part).x,
      ahead: m.project(now + by).probe(part).x,
      back: m.project(Math.max(0, now - by)).probe(part).x,
      state: h?.state,
      weight: h?.weightOf(part),
      marks: m.marks(-1e6, 1e6).map((k: Any) => [k.mark, k.timestamp]),
    };
  };

  it.each(Object.keys(states))('%s: gives the pose nothing, and stands as it would aloud', (s) => {
    const [aloud, muted, absent] = [run(s, 'aloud'), run(s, 'muted'), run(s, 'absent')];
    for (const read of ['pose', 'ahead', 'back'] as const)
      expect([read, muted[read]]).toEqual([read, absent[read]]);
    for (const read of ['state', 'weight', 'marks'] as const)
      expect([read, muted[read]]).toEqual([read, aloud[read]]);
  });
});
