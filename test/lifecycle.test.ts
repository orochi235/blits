import { readdirSync, readFileSync } from 'node:fs';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { watched } from '../src/engine/mix/debug/watch.js';
import { mix } from '../src/engine/mix/mixer.js';
import { ticker } from '../src/engine/time/transport/ticker.js';
import { transport } from '../src/engine/time/transport/transport.js';
import { bind } from '../src/engine/voice/bind.js';
import { keys } from '../src/values/motion/patch.js';

// Every member of a public object that can end says here what it does in each phase, so a member
// added to one fails until it does too. `docs/superpowers/specs/2026-12-18-lifecycle-design.md`
// has the rules these tables hold to.

/** The names a public interface declares, read from its source. */
function membersOf(file: string, name: string): string[] {
  const text = readFileSync(new URL(`../src/types/${file}.ts`, import.meta.url), 'utf8');
  const body = new RegExp(`^export interface ${name}\\b[^{]*\\{\\n([\\s\\S]*?)^\\}`, 'm').exec(
    text,
  );
  if (body === null) throw new Error(`no interface ${name} in types/${file}.ts`);
  const names = [...(body[1] as string).matchAll(/^ {2}(?:readonly )?(\w+)\??(?=[<(:])/gm)];
  return [...new Set(names.map((m) => m[1] as string))].sort();
}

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
    horizon: "how far back the transport's history reaches, which moves on",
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
    expect(said).toEqual(membersOf('mix', 'Mix'));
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
    expect([...said].sort()).toEqual(membersOf('voice', 'Handle'));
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

  it('settles at the next sync where the host picks a branch without its cue', async () => {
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
    m.tape.switchBranch(other.id);
    expect(h.state).toBe('done');
    m.sync(40);
    expect(await settles(done)).toBeUndefined();
  });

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

// What a host ends itself refuses the calls that would start something, and ending it again does
// nothing. `quiet` members do nothing once it has ended, `answers` still answer.
describe('what a host ended itself', () => {
  interface Ended {
    /** The public interface its members are read from. */
    of: [file: string, name: string];
    make: () => Any;
    refuses?: Record<string, (x: Any) => unknown>;
    quiet?: Record<string, (x: Any) => unknown>;
    answers?: Record<string, (x: Any) => unknown>;
  }
  const synced = () => {
    const m: Any = mix<Part, Pose>(KIT, { history: { ms: 1000, tape }, name: 'm' });
    m.sync(0);
    return m;
  };
  const entryOf = (m: Any): Any => [...watched().entries()].find((e: Any) => e.mix === m);

  const things: Record<string, Ended> = {
    'a closed ticker': {
      of: ['ticker', 'Ticker'],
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
    'a freed hold': {
      of: ['watch', 'Hold'],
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
        step: (h) => h.step(10),
      },
      quiet: { free: (h) => h.free() },
      answers: { mixes: (h) => h.mixes.length, now: (h) => h.now, reach: (h) => h.reach },
    },
    'a canceled booker': {
      of: ['place', 'Booker'],
      make: () => {
        const b = synced().book({ clock: () => 0, ahead: 100, late: 40, take: () => undefined });
        b.cancel();
        return b;
      },
      quiet: { cancel: (b) => b.cancel() },
      answers: { at: (b) => b.at(10) },
    },
  };

  describe.each(Object.entries(things))('%s', (_, thing) => {
    const all = () => ({ ...thing.refuses, ...thing.quiet, ...thing.answers });

    it('says what every member does', () => {
      expect(Object.keys(all()).sort()).toEqual(membersOf(...thing.of));
    });
    it.each(Object.entries(thing.refuses ?? {}))('refuses %s', (_name, call) => {
      const ended = thing.make();
      expect(() => call(ended)).toThrow(/^blits: /);
    });
    it.each(Object.entries(thing.quiet ?? {}))('does nothing on %s', (_name, call) => {
      const ended = thing.make();
      expect(() => call(ended)).not.toThrow();
    });
    it.each(Object.entries(thing.answers ?? {}))('answers %s', (_name, call) => {
      expect(call(thing.make())).toBeDefined();
    });
  });

  it('refuses a cue on a dropped binding, and drops it again quietly', () => {
    const bound = bind<Part, Pose>(synced(), part);
    bound.drop();
    expect(() => bound.cue({ patch: line() })).toThrow(/dropped/);
    expect(() => bound.drop()).not.toThrow();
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
