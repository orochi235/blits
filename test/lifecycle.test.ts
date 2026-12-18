import { readFileSync } from 'node:fs';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { transport } from '../src/engine/time/transport/transport.js';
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
