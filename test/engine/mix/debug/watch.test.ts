import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { lean } from '../../../../src/lean.js';
import type { Mix, Watched, WatchedFrame } from '../../../../src/types.js';
import { glide, tween } from '../../../../src/values/motion/motion.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { messages, thrownLater } from '../../../later.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const a: Part = { id: 'a' };

/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<Part, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

const taped = { history: { ms: 10_000, tape } };

afterEach(() => {
  watched().history = undefined;
});

describe('the registry', () => {
  it('lists a mix with its release and name, from mix and from lean', () => {
    const m = mix<Part, Pose>(K, { name: 'stock' });
    const l = lean.create<Part, Pose>(K, { name: 'lean' });
    expect(entryOf(m).name).toBe('stock');
    expect(entryOf(m).release).toMatch(/^\d+\.\d+\.\d+/);
    expect(entryOf(l).name).toBe('lean');
  });

  it('does not list the mixes a projection makes for itself', () => {
    const m = mix<Part, Pose>(K, taped);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    const before = watched().entries().length;
    m.project(50).probe(a);
    m.project(500).probe(a);
    expect(watched().entries().length).toBe(before);
  });

  it('is the one registry another copy of blits lists its mixes in', async () => {
    const path = '../../../../src/engine/mix/debug/watch.js?copy';
    const other = (await import(
      /* @vite-ignore */ path
    )) as typeof import('../../../../src/engine/mix/debug/watch.js');
    expect(other.watched).not.toBe(watched);
    expect(other.watched()).toBe(watched());
  });

  it('knows a history the registry gave a transport another copy of blits made', async () => {
    const path = '../../../../src/engine/mix/debug/watch.js?copy';
    const other = (await import(
      /* @vite-ignore */ path
    )) as typeof import('../../../../src/engine/mix/debug/watch.js');
    const t = transport({ history: { ms: 5000 } });
    const m = mix<Part, Pose>(K, { transport: t });
    expect(entryOf(m).history?.added).toBe(false);
    other.gave(t);
    expect(entryOf(m).history?.added).toBe(true);
  });

  it('tells a listener of each mix made', () => {
    const heard: string[] = [];
    const off = watched().on((c) => {
      if (c.kind === 'add') heard.push(c.entry.name ?? '');
    });
    mix<Part, Pose>(K, { name: 'heard' });
    off();
    mix<Part, Pose>(K, { name: 'unheard' });
    expect(heard).toEqual(['heard']);
  });

  it('tells every listener of a mix made and closed, past one that throws', () => {
    const heard: string[] = [];
    const offs = [
      watched().on(() => {
        throw new Error('listener');
      }),
      watched().on((c) => heard.push(c.kind)),
    ];
    let m: Mix<Part, Pose> | undefined;
    const errors = thrownLater(() => {
      m = mix<Part, Pose>(K, { name: 'past a throw' });
      m.close();
    });
    for (const off of offs) off();
    expect(heard).toEqual(['add', 'gone']);
    expect(messages(errors)).toEqual(['listener', 'listener']);
    expect(
      watched()
        .entries()
        .some((e) => e.mix === m),
    ).toBe(false);
  });

  it("gives a mix the registry's history where it names none, and says so", () => {
    watched().history = { ms: 5000 };
    expect(entryOf(mix<Part, Pose>(K)).history).toEqual({ ms: 5000, tape: false, added: true });
    expect(entryOf(mix<Part, Pose>(K, { history: { ms: 100 } })).history).toEqual({
      ms: 100,
      tape: false,
      added: false,
    });
    watched().history = undefined;
    const shared = transport();
    watched().history = { ms: 5000 };
    expect(entryOf(mix<Part, Pose>(K, { transport: shared })).history).toBeUndefined();
    const t = transport();
    expect(entryOf(mix<Part, Pose>(K, { transport: t })).history?.added).toBe(true);
  });
});

describe('labels', () => {
  it("takes the mix's labelOf, else guesses from the subject", () => {
    const m = mix<unknown, Pose>(K, {
      labelOf: (s: unknown) => (s === 'named' ? 'given' : undefined),
    });
    const e = entryOf(m);
    class Mesh {}
    const mesh = new Mesh();
    expect(e.label('named')).toBe('given');
    expect(e.label('a')).toBe('a');
    expect(e.label(7)).toBe('7');
    expect(e.label({ name: 'hero' })).toBe('hero');
    expect(e.label({ id: 3 })).toBe('3');
    expect(e.label(mesh)).toMatch(/^Mesh #\d+$/);
    expect(e.label(mesh)).toBe(e.label(mesh));
    expect(e.label({})).toMatch(/^Object #\d+$/);
  });
});

describe('watching', () => {
  it('hands over each frame the host read, with copies of its poses', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    const out = { x: 0 };
    m.sync(0);
    m.probe(a, out);
    m.sync(100);
    m.probe(a, out);
    m.sync(200);
    expect(frames.map((f) => f.now)).toEqual([0, 100]);
    expect(frames.map((f) => f.probed[0]?.pose.x)).toEqual([0, 100]);
    expect(frames[0]?.probed[0]?.subject).toBe(a);
    expect(frames[1]?.voices).toEqual(m.voices());
    off();
  });

  it('copies the rest of a pose that holds what cannot be copied', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    const out = { x: 0, list: [1, 2], f: () => 1 };
    m.sync(0);
    m.probe(a, out);
    out.list.push(3);
    m.sync(100);
    const pose = frames[0]?.probed[0]?.pose as unknown as typeof out;
    expect(pose.list).toEqual([1, 2]);
    expect(pose.f).toBe(out.f);
    off();
  });

  it('records what pull wrote and what drain handed the host, who still gets it', () => {
    const m = mix<Part, Pose>(K);
    const pinger = patch<Part, Pose>(
      0,
      (_p, _s, st) => {
        st.send('ping');
        return { x: 1 };
      },
      { writes: ['x'] },
    );
    m.cue({ patch: pinger, start: 0 });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    m.sync(0);
    const into = { x: new Float64Array(1) };
    m.pull([a], into);
    const got = m.drain();
    m.sync(16);
    expect(got.map((e) => e.event)).toEqual(['ping']);
    expect(frames[0]?.sent.map((e) => e.event)).toEqual(['ping']);
    expect(frames[0]?.pulled[0]?.columns.x?.[0]).toBe(1);
    expect(frames[0]?.pulled[0]?.columns.x).not.toBe(into.x);
    off();
  });

  for (const lanes of [true, false])
    it(`syncs on past a watcher that throws, and still hands the frame to the rest${lanes ? '' : ', without lanes'}`, () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.cue({ patch: clock, start: 0 });
      const e = entryOf(m);
      const bad = e.watch(() => {
        throw new Error('watch');
      });
      const nows: number[] = [];
      const good = e.watch((f) => nows.push(f.now));
      m.sync(0);
      m.probe(a);
      const errors = thrownLater(() => m.sync(100));
      expect(messages(errors)).toEqual(['watch']);
      expect(m.now).toBe(100);
      expect(nows).toEqual([0]);
      bad();
      good();
    });

  it("hands over each mix's frame at the sync, though a watcher drops its own mix", () => {
    const t = transport();
    const one = mix<Part, Pose>(K, { transport: t });
    const two = mix<Part, Pose>(K, { transport: t });
    for (const m of [one, two]) m.cue({ patch: clock, start: 0 });
    t.sync(0);
    const got: string[] = [];
    const offs = [
      entryOf(one).watch(() => {
        got.push('one');
        t.drop(one);
      }),
      entryOf(two).watch(() => got.push('two')),
    ];
    one.probe(a);
    two.probe(a);
    t.sync(16);
    expect(got).toEqual(['one', 'two']);
    for (const off of offs) off();
  });

  it('reads on where a watcher handed the last frame by a read stops watching', () => {
    const m = mix<Part, Pose>(K, taped);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    const off = entryOf(m).watch(() => off());
    m.probe(a);
    m.seek(0);
    expect(m.probe(a).x).toBe(0);
    m.sync(200);
    m.pull([a], { x: new Float64Array(1) });
    const off2 = entryOf(m).watch(() => off2());
    m.probe(a);
    m.seek(100);
    expect(() => m.pull([a], { x: new Float64Array(1) })).not.toThrow();
  });

  it('reads an iterable pull is given no further than pull does', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    let made = 0;
    let closed = false;
    function* many() {
      try {
        while (made < 1000) yield { id: String(made++) };
      } finally {
        closed = true;
      }
    }
    expect(() => m.pull(many(), { x: new Float64Array(10) })).toThrow(RangeError);
    expect(made).toBe(11);
    expect(closed).toBe(true);
    const parts = [a, { id: 'b' }];
    m.pull(new Set(parts), { x: new Float64Array(2) });
    m.sync(16);
    expect(frames[0]?.pulled.map((p) => p.subjects)).toEqual([parts]);
    off();
  });

  it('leaves a later watch with the same callback to its own stop', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const e = entryOf(m);
    const nows: number[] = [];
    const fn = (f: WatchedFrame<Part, Pose>) => nows.push(f.now);
    const first = e.watch(fn);
    first();
    const second = e.watch(fn);
    first();
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(nows).toEqual([0]);
    second();
  });

  it('leaves the host its own methods, and stops handing reads over with the last watcher', () => {
    const m = mix<Part, Pose>(K);
    const e = entryOf(m);
    const one = e.watch(() => {});
    const two = e.watch(() => {});
    const watching = () => (m as unknown as { watching: object | null }).watching;
    for (const k of ['probe', 'pull', 'drain']) expect(Object.hasOwn(m, k)).toBe(false);
    one();
    expect(watching()).not.toBeNull();
    two();
    expect(watching()).toBeNull();
    expect(debugOf(m)).toBeNull();
  });

  it('lists subjects the voices name and those the host read', () => {
    const m = mix<Part, Pose>(K);
    const b: Part = { id: 'b' };
    m.cue({ patch: clock, subjects: [b] });
    const e = entryOf(m);
    const off = e.watch(() => {});
    m.sync(0);
    m.probe(a);
    expect(new Set(e.subjects())).toEqual(new Set([a, b]));
    const c: Part = { id: 'c' };
    m.cue({
      patch: patch<Part, Pose>(10, () => ({ x: 1 }), { writes: ['x'] }),
      subjects: [c],
      start: 0,
    });
    m.sync(100);
    expect(e.subjects()).not.toContain(c);
    // A subject the host read once drops out two frames later.
    m.sync(200);
    m.sync(300);
    m.probe({ id: 'z' });
    m.sync(400);
    m.probe(b);
    m.sync(500);
    m.probe(b);
    expect(e.subjects().map((x) => x.id)).not.toContain('z');
    off();
  });

  it('drops a subject read once two frames on, though nothing is read since', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const e = entryOf(m);
    const off = e.watch(() => {});
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(e.subjects()).toContain(a);
    m.sync(200);
    expect(e.subjects()).not.toContain(a);
    off();
  });

  it('reads a subject the host never probed without starting its slew', () => {
    const run = (look: boolean) => {
      const m = mix<Part, Pose>(K, { history: { ms: 2000 } });
      const rising = slew<Part>(() => 1, { riseMs: 1000, from: 0 });
      m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 100 }), { writes: ['x'] }), weight: rising });
      m.sync(0);
      m.sync(500);
      const read = look ? entryOf(m).read(a).x : Number.NaN;
      m.sync(1000);
      return { read, x: m.probe(a).x };
    };
    // A probe at 500 would have started the slew there, and 1000 would read half of it.
    expect(run(true).x).toBe(run(false).x);
    expect(run(true).read).toBe(0);
  });
});

describe('what an entry tells', () => {
  it("names the channels, a voice's name and tags, and reads back in time", () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    const h = m.cue({ patch: clock, start: 0, name: 'tick', tags: ['beat'] });
    const e = entryOf(m);
    m.sync(0);
    m.sync(300);
    expect(e.channels).toEqual(['x']);
    expect(e.kinds).toEqual(['sum']);
    expect(e.voice(h)).toEqual({ name: 'tick', tags: ['beat'] });
    expect(e.voice(mix<Part, Pose>(K).cue({ patch: clock }))).toBeUndefined();
    expect(e.read(a, 100).x).toBe(100);
    expect(e.reach).toBe(0);
    expect(entryOf(mix<Part, Pose>(K)).reach).toBeNaN();
    expect(e.read(a).x).toBe(300);
  });

  it("gives a bounded voice's circle, live, or its finder, and none for an unbounded one", () => {
    const m = mix<Part, Pose>(K);
    m.plot([a], new Float64Array([0, 0]));
    const area = { x: 0, y: 0, r: 5 };
    const bounded = m.cue({ patch: clock, weight: () => 1, within: area });
    const around = m.cue({ patch: clock, weight: m.around({ x: 1, y: 1, r: 2 }) });
    const e = entryOf(m);
    expect(e.voice(bounded)?.within).toBe(area);
    expect(e.voice(around)?.within).toEqual({ x: 1, y: 1, r: 2 });
    expect(e.voice(m.cue({ patch: clock }))?.within).toBeUndefined();
    const finder = { find: () => 0 };
    expect(e.voice(m.cue({ patch: clock, weight: () => 1, within: finder }))?.within).toBe(finder);
  });

  it('gives the axes its positions have now, and none before it has any', () => {
    const m = mix<Part, Pose>(K);
    const e = entryOf(m);
    expect(e.axes).toBeUndefined();
    for (const axes of [1, 2, 3] as const) {
      m.plot([a], new Float64Array(axes), { axes });
      expect(e.axes).toBe(axes);
    }
  });
});

describe('holding', () => {
  function setup(opts: Parameters<typeof mix>[1] = taped) {
    const m = mix<Part, Pose>(K, opts);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    return { m, e: entryOf(m) };
  }

  it("pauses the mix on the host's frames, and plays it at the hold's rate", () => {
    const { m, e } = setup();
    const h = e.hold();
    m.sync(200);
    expect(m.probe(a).x).toBe(100);
    h.rate = 0.5;
    m.sync(300);
    expect(m.probe(a).x).toBe(150);
    h.free();
  });

  it('lets a host sleep on a mix held at rate 0, and wakes it when the rate or hold changes', () => {
    const { m, e } = setup();
    expect(m.inert).toBe(false);
    const h = e.hold();
    let woke = 0;
    m.onWake(() => woke++);
    m.sync(200);
    expect(m.inert).toBe(true);
    h.rate = 0.5;
    expect(woke).toBe(1);
    m.sync(300);
    expect(m.inert).toBe(false);
    h.rate = 0;
    m.sync(400);
    expect(m.inert).toBe(true);
    woke = 0;
    h.free();
    expect(woke).toBe(1);
    m.sync(500);
    expect(m.inert).toBe(false);
  });

  it('steps, and wakes a host sleeping on the mix', () => {
    const { m, e } = setup();
    const h = e.hold();
    let woke = 0;
    m.onWake(() => woke++);
    m.sync(116);
    woke = 0;
    h.step(100);
    expect(m.probe(a).x).toBe(200);
    expect(woke).toBeGreaterThan(0);
    h.free();
  });

  it('seeks back, and the page shows the earlier pose', () => {
    const { m, e } = setup();
    m.sync(300);
    const h = e.hold();
    expect(h.reach).toBe(0);
    h.seek(50);
    expect(m.probe(a).x).toBe(50);
    m.sync(400);
    expect(m.probe(a).x).toBe(50);
    h.free();
  });

  it('seeks to a frame by its number, as the mix does', () => {
    const { m, e } = setup();
    m.sync(100);
    const frame = m.seq;
    m.sync(300);
    const h = e.hold();
    h.seek({ frame });
    expect(m.now).toBe(100);
    expect(m.probe(a).x).toBe(100);
    h.free();
  });

  it('records nothing it does on the tape', () => {
    const { m, e } = setup();
    const t = m.tape as NonNullable<typeof m.tape>;
    const depth = t.undoDepth();
    const h = e.hold();
    h.rate = 2;
    h.step(50);
    h.seek(20);
    h.rate = 0;
    h.free();
    expect(t.undoDepth() + (t.branches().find((b) => b.current)?.length ?? 0)).toBe(depth);
  });

  it("carries on from where it was left, then makes the host's clock calls", () => {
    const { m, e } = setup();
    const h = e.hold();
    m.rate = 2;
    expect(m.rate).toBe(1);
    h.step(400);
    h.free();
    expect(m.rate).toBe(2);
    m.sync(5000);
    expect(m.probe(a).x).toBe(500);
    m.sync(5016);
    expect(m.probe(a).x).toBe(532);
  });

  it('leaves the calls ahead of a seek back on the tape, and plays them again', () => {
    const { m, e } = setup();
    const late = patch<Part, Pose>(0, () => ({ x: 1000 }), { writes: ['x'] });
    m.sync(200);
    m.cue({ patch: late, start: 200 });
    m.sync(300);
    const h = e.hold();
    h.seek(150);
    expect(m.probe(a).x).toBe(150);
    // The host's own call, made behind what the tape holds, is not recorded.
    const depth = (m.tape as NonNullable<typeof m.tape>).undoDepth();
    m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 0 }), { writes: ['x'] }), start: 150 });
    expect((m.tape as NonNullable<typeof m.tape>).undoDepth()).toBe(depth);
    h.rate = 1;
    m.sync(400);
    expect(m.probe(a).x).toBe(250 + 1000);
    h.free();
  });

  it("makes the host's own seek once freed, not while held", () => {
    const { m, e } = setup();
    m.sync(300);
    const h = e.hold();
    m.seek(50);
    expect(m.probe(a).x).toBe(300);
    h.free();
    expect(m.probe(a).x).toBe(50);
  });

  it.each([-1, -0.5])('steps on, not back, while the mix runs back at rate %d', (r) => {
    const m = mix<Part, Pose>(K, taped);
    m.cue({ patch: clock });
    for (let t = 0; t <= 1000; t += 20) m.sync(t);
    m.rate = r;
    for (let t = 1020; t <= 1200; t += 20) m.sync(t);
    const before = m.now;
    const h = entryOf(m).hold();
    h.step(100);
    expect(m.now).toBe(before + 100);
    h.step(100);
    expect(m.now).toBe(before + 200);
    h.free();
  });

  it("refuses a host's seek or ramp the mix could not make, when made, and plays its later calls", () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.cue({ patch: clock });
    for (let t = 0; t <= 3000; t += 20) m.sync(t);
    const h = entryOf(m).hold();
    expect(() => m.seek(-5000)).toThrow(/older/);
    expect(() => m.seek(1000)).toThrow(/older/);
    expect(() => m.ramp(1, Number.NaN)).toThrow(RangeError);
    expect(() => h.step(Number.NaN)).toThrow(RangeError);
    expect(() => h.step(-5)).toThrow(RangeError);
    m.rate = 0.5;
    h.free();
    expect(m.rate).toBe(0.5);
  });

  it("takes a host's seek to a time prepare paged back in, and refuses a frame that is not a whole number", async () => {
    const m = mix<Part, Pose>(K, {
      history: { ms: 100, tape, store: memoryStore() },
      keyOf: (p: Part) => p.id,
    });
    m.cue({ patch: clock });
    for (let t = 0; t <= 1200; t += 16) m.sync(t);
    await m.prepare(400);
    const h = entryOf(m).hold();
    expect(() => m.seek(400)).not.toThrow();
    expect(() => m.seek({ frame: 1.5 })).toThrow(RangeError);
    expect(() => m.seek({ frame: Number.NaN })).toThrow(RangeError);
    expect(() => h.free()).not.toThrow();
    expect(m.now).toBe(400);
    expect(m.probe(a).x).toBe(400);
  });

  it('never reaches past now, on a mix rebased before every sync', () => {
    const m = mix<Part, Pose>(K, taped);
    m.cue({ patch: clock });
    m.sync(842.1);
    for (let k = 1; k <= 5; k++) {
      m.rebase();
      m.sync(842.1 + k * 333.3);
    }
    const h = entryOf(m).hold();
    expect(h.reach).toBeLessThanOrEqual(h.now);
    h.free();
  });

  it('hands a watcher the frames a hold plays', () => {
    const { m, e } = setup();
    const seen: number[] = [];
    const off = e.watch((f) => seen.push(f.probed[0]?.pose.x ?? Number.NaN));
    const h = e.hold();
    h.step(50);
    m.probe(a);
    h.step(50);
    m.probe(a);
    m.sync(116);
    expect(seen).toEqual([150, 200]);
    h.free();
    off();
  });

  it("plays the host's later calls at their own mix time after a paused seek back", () => {
    const m = mix<Part, Pose>(K, taped);
    const v = m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(200);
    v.rate = 0;
    m.sync(300);
    const h = entryOf(m).hold();
    h.seek(150);
    m.sync(400);
    m.sync(1000);
    expect(m.probe(a).x).toBe(150);
    h.rate = 1;
    m.sync(1150);
    expect(m.probe(a).x).toBe(200);
    h.free();
  });

  it("seeks the host's frame by its time once freed, where the hold's seek let it go", () => {
    const { m, e } = setup();
    m.sync(200);
    const frame = m.seq;
    m.sync(300);
    const h = e.hold();
    m.seek({ frame });
    h.seek(50);
    h.free();
    expect(m.now).toBe(200);
    expect(m.probe(a).x).toBe(200);
  });

  it("seeks the host's frame by its number once freed, where the hold's seek kept it", () => {
    const { m, e } = setup();
    m.sync(200);
    const frame = m.seq;
    m.sync(300);
    m.sync(400);
    const h = e.hold();
    m.seek({ frame });
    h.seek(350);
    h.free();
    expect(m.now).toBe(200);
    expect(m.probe(a).x).toBe(200);
  });

  it("seeks the frame the host named, though it reuses the selector before the hold's free", () => {
    const m = mix<Part, Pose>(K, taped);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    const first = m.seq;
    m.sync(100);
    const second = m.seq;
    m.sync(200);
    const h = entryOf(m).hold();
    const to = { frame: first };
    m.seek(to);
    to.frame = second;
    h.free();
    expect(m.now).toBe(0);
  });

  it("refuses the host's seek to a frame the hold's seek let go at once", () => {
    const { m, e } = setup();
    m.sync(200);
    const frame = m.seq;
    m.sync(300);
    const h = e.hold();
    h.seek(50);
    expect(() => m.seek({ frame })).toThrow(/not one this mix's history holds/);
    expect(() => h.free()).not.toThrow();
  });

  it('seeks ahead while paused', () => {
    const { m, e } = setup();
    const h = e.hold();
    h.seek(500);
    expect(m.probe(a).x).toBe(500);
    h.free();
  });

  it("leaves the host's rate and its ramp as they were", () => {
    const { m, e } = setup();
    m.rate = 2;
    m.sync(200);
    const h = e.hold();
    h.rate = 0.5;
    m.sync(300);
    h.free();
    m.seek(250);
    m.sync(400);
    m.sync(500);
    expect(m.probe(a).x).toBeCloseTo(450, 6);
    m.ramp(3, 1000);
    m.sync(1000);
    const again = e.hold();
    again.free();
    // The gap to the host's next sync is the hold's, taken out; the ramp goes on after it.
    m.sync(3000);
    expect(m.rate).toBe(2.5);
    m.sync(3500);
    expect(m.rate).toBe(3);
  });

  it('steps from a rebase the host asked for before the hold', () => {
    const { m, e } = setup();
    m.rebase();
    const h = e.hold();
    h.step(100);
    expect(m.now).toBe(200);
    h.free();
  });

  it('refuses a bad rate from the host at once, and frees whatever a queued call throws', () => {
    const { m, e } = setup();
    const h = e.hold();
    expect(() => {
      m.rate = Number.NaN;
    }).toThrow(RangeError);
    h.free();
    expect(debugOf(m)).toBeNull();
    m.rate = 3;
    expect(m.rate).toBe(3);
  });

  it('refuses a second hold, and holds every mix on a shared transport', () => {
    const t = transport(taped);
    const one = mix<Part, Pose>(K, { transport: t });
    const two = mix<Part, Pose>(K, { transport: t });
    const h = entryOf(one).hold();
    expect(() => entryOf(two).hold()).toThrow(/held already/);
    expect(h.mixes).toEqual([one, two]);
    h.free();
    expect(() => entryOf(two).hold().free()).not.toThrow();
  });

  it("refuses the host's seek on a mix without history at once, ahead or back", () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = entryOf(m).hold();
    expect(() => m.seek(m.now + 100)).toThrow(/history/);
    expect(() => m.seek({ frame: m.seq })).toThrow(/history/);
    expect(thrownLater(() => h.free())).toEqual([]);
  });

  it('without history, reaches only now and cannot seek back', () => {
    const { e } = setup({});
    const h = e.hold();
    expect(h.reach).toBe(h.now);
    expect(() => h.seek(50)).toThrow(/history/);
    h.free();
  });
});

/** What takes the host's syncs while the mix is watched or held. */
const debugOf = (m: Mix<Part, Pose>) => (m as Mixer<Part, Pose>).transport.debug;

describe('closing a mix', () => {
  it('takes it off the list and tells listeners, once', () => {
    const m = mix<Part, Pose>(K, { name: 'closing' });
    const r = watched();
    const entry = r.entries().find((e) => e.mix === m);
    expect(entry).toBeDefined();
    const seen: unknown[] = [];
    const off = r.on((change) => seen.push(change));
    m.close();
    m.close();
    off();
    expect(r.entries().some((e) => e.mix === m)).toBe(false);
    expect(seen).toEqual([{ kind: 'gone', id: entry?.id }]);
  });

  it('stops its watchers and frees its hold', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    const e = entryOf(m);
    const frames: unknown[] = [];
    const off = e.watch((f) => frames.push(f));
    const h = e.hold();
    m.close();
    for (const k of ['probe', 'pull', 'drain'])
      expect(m[k as 'probe']).toBe(Object.getPrototypeOf(m)[k]);
    expect(debugOf(m)).toBeNull();
    m.sync(100);
    m.sync(200);
    expect(m.probe(a).x).toBe(100);
    expect(frames).toEqual([]);
    expect(() => h.seek(0)).toThrow(/freed/);
    off();
  });

  it('refuses a watcher or a hold through an entry kept past the close', () => {
    const m = mix<Part, Pose>(K);
    const e = entryOf(m);
    m.close();
    expect(() => e.watch(() => {})).toThrow(/closed/);
    expect(() => e.hold()).toThrow(/closed/);
    for (const k of ['probe', 'pull', 'drain'])
      expect(m[k as 'probe']).toBe(Object.getPrototypeOf(m)[k]);
    expect(debugOf(m)).toBeNull();
  });

  it('frees a hold whose waking closes the last mix on its transport', () => {
    const t = transport();
    const m = mix<Part, Pose>(K, { transport: t });
    t.sync(0);
    const e = entryOf(m);
    const off = t.onWake(() => m.close());
    let h: ReturnType<typeof e.hold> | undefined;
    expect(thrownLater(() => (h = e.hold()))).toEqual([]);
    off();
    expect(() => {
      if (h) h.rate = 1;
    }).toThrow(/freed/);
    expect(debugOf(m)).toBeNull();
  });

  it('leaves a hold that another listed mix on its transport shares', () => {
    const t = transport();
    const one = mix<Part, Pose>(K, { transport: t });
    const two = mix<Part, Pose>(K, { transport: t });
    two.cue({ patch: clock, start: 0 });
    t.sync(0);
    const h = entryOf(one).hold();
    one.close();
    t.sync(100);
    t.sync(200);
    expect(two.probe(a).x).toBe(0);
    two.close();
    expect(() => h.seek(0)).toThrow(/freed/);
  });
});

it('knows subjects read before the first sync without a watcher', () => {
  const m = mix<Part | string, Pose>(K);
  const e = entryOf(m);
  expect(e.knows?.(a)).toBe(false);
  m.probe(a);
  m.pull(['pulled'], { x: new Float64Array(1) });
  expect(e.knows?.(a)).toBe(true);
  expect(e.knows?.('pulled')).toBe(true);
  expect(e.knows?.('unread')).toBe(false);
  m.close();
});

it('lets go of the subjects read before the first sync once the mix samples', () => {
  const m = mix<Part | string, Pose>(K);
  const e = entryOf(m);
  m.pull(['pulled'], { x: new Float64Array(1) });
  expect(e.knows?.('pulled')).toBe(true);
  m.sync(0);
  expect(e.knows?.('pulled')).toBe(false);
  m.pull(['pulled'], { x: new Float64Array(1) });
  expect(e.knows?.('pulled')).toBe(true);
  m.close();
});

it('keeps every member’s early reads when a reduce callback interrupts a shared sync', () => {
  const t = transport();
  const first = mix<Part, Pose>(K, { transport: t });
  let fail = true;
  const second = mix<Part, Pose>(K, {
    transport: t,
    reduce: () => {
      if (fail) throw new Error('reduce failed');
      return false;
    },
  });
  first.probe(a);
  second.probe(a);
  expect(() => t.sync(0)).toThrow('reduce failed');
  const known = () => [first, second].map((m) => entryOf(m).knows?.(a));
  expect(known()).toEqual([true, true]);
  fail = false;
  t.sync(16);
  expect(known()).toEqual([false, false]);
  first.close();
  second.close();
});

it('lists a subject only a role probe read while watched, and does not know it', () => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  e.watch(() => {});
  m.cue({ patch: clock, role: 'arm' });
  for (const synced of [false, true]) {
    if (synced) m.sync(0);
    m.probe(a, undefined, { role: 'arm' });
    expect(e.subjects()).toEqual([a]);
    expect(e.knows?.(a)).toBe(false);
  }
  m.close();
});

it('reads the initial pose before syncing without discovering a live subject', () => {
  const m = mix<Part, Pose>(K);
  const e = entryOf(m);
  expect(e.read(a)).toEqual({ x: 0 });
  expect(e.knows?.(a)).toBe(false);
  m.close();
});

it('reads a dropped mix at its stopping point without discovering a live subject', () => {
  const t = transport();
  const m = mix<Part, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  const e = entryOf(m);
  t.drop(m);
  t.sync(300);
  expect(e.knows?.(a)).toBe(false);
  expect(e.read(a).x).toBe(100);
  expect(e.knows?.(a)).toBe(false);
  m.close();
});

it('inspects a prepared page repeatedly without extending live reach or changing the page', async () => {
  const m = mix<Part, Pose>(K, {
    history: { ms: 100, tape, store: memoryStore() },
    name: 'watched page',
    grid: 10,
    keyOf: (subject: Part) => subject.id,
  });
  const e = entryOf(m);
  m.cue({ patch: clock, start: 0 });
  m.sync(0);
  m.sync(20);
  const expected = m.probe(a).x;
  m.sync(500);
  m.sync(1000);
  const reach = e.reach;
  await m.prepare(20);
  expect(e.read(a, 20).x).toBe(expected);
  expect(e.sampledAt?.(23)).toBe(20);
  expect(e.reach).toBe(reach);
  expect(e.read(a, 20).x).toBe(expected);
  const h = e.hold();
  h.seek(20);
  expect(h.now).toBe(20);
  h.free();
  m.close();
});

it('reads a paged motion release without restoring it to the live patch', async () => {
  const store = memoryStore();
  const m = mix<string, Pose>(K, { history: { ms: 150, every: 50, tape, store } });
  const p = glide<string, Pose>('x', { from: 0, velocity: 100 });
  let at40 = 0;
  for (let t = 0; t < 600; t += 20) {
    m.sync(t);
    if (t === 0) m.cue({ patch: p });
    if (t === 20) p.set('a', 5);
    if (t === 200) m.drop('a');
    if (t === 380) m.mute({ over: 0 });
    if (t === 520) m.drop('b');
    const pose = m.probe('a');
    if (t === 40) at40 = pose.x;
    m.probe('b');
  }
  expect([...store.held.values()].some((r) => r.stream === 'released')).toBe(true);
  const e = entryOf(m);
  const before = p.read('a', 580);
  const reach = e.reach;
  await m.prepare(40);
  expect(e.read('a', 40).x).toBe(at40);
  expect(e.reach).toBe(reach);
  expect(p.read('a', 580)).toEqual(before);
  expect(e.read('a', 40).x).toBe(at40);
  m.close();
});

it('reads a mix as it stands though a sibling dropped in the same frame', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const m = mix<Part, Pose>(K, { transport: t });
  const other = mix<Part, Pose>(K, { transport: t });
  const e = entryOf(m);
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  expect(m.probe(a).x).toBe(100);
  m.mute({ over: 0 });
  expect(e.read(a).x).toBe(0);
  t.drop(other);
  expect(e.read(a).x).toBe(0);
  expect(e.read(a, m.now).x).toBe(0);
  m.close();
  other.close();
});

it('keeps a dropped mix’s reach where it stopped while its empty transport runs back', () => {
  const t = transport();
  const m = mix<Part, Pose>(K, { transport: t });
  t.sync(0);
  t.sync(100);
  const e = entryOf(m);
  t.drop(m);
  t.rate = -1;
  t.sync(150);
  expect(t.now).toBe(50);
  expect(e.reach).toBe(100);
  m.close();
});

it('skips a registry subscription stopped during the same dispatch', () => {
  const registry = watched();
  const first = registry.on(() => second());
  const heard: unknown[] = [];
  const second = registry.on((change) => heard.push(change));
  const m = mix<Part, Pose>(K);
  try {
    expect(heard).toEqual([]);
  } finally {
    first();
    second();
    m.close();
  }
});

it.each(['mix', 'transport'])('reports the sampled grid through taped %s writes', (owner) => {
  const t = transport(taped);
  const m = mix<Part, Pose>(K, { transport: t });
  const grid = owner === 'mix' ? m : t;
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  grid.grid = 50;
  t.sync(250);
  grid.grid = 25;
  t.sync(350);
  grid.grid = 0;
  t.sync(450);
  t.seek(60);
  const entry = entryOf(m);
  for (const at of [70, 230, 290, 410]) {
    expect(entry.sampledAt?.(at)).toBeCloseTo(entry.read(a, at).x);
  }
  expect(m.now).toBe(60);
});

it('restores a paged stretch for every inspected voice sharing its motion', async () => {
  const store = memoryStore();
  const m = mix<string, Pose>(K, { history: { ms: 100, every: 50, tape, store } });
  const p = tween<string, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p, subjects: ['a'] });
  m.cue({ patch: p, subjects: ['b'] });
  m.probe('a');
  m.probe('b');
  m.sync(100);
  p.to('a', 30);
  m.probe('a');
  m.sync(150);
  const shown = m.probe('a').x;
  expect(shown).toBeGreaterThan(0);
  for (const at of [350, 500, 700, 900]) {
    m.sync(at);
    if (at === 350) p.to('a', 50);
    m.probe('a');
    m.probe('b');
  }
  expect([...store.held.values()].some((r) => r.stream === 'stretch')).toBe(true);
  const entry = entryOf(m);
  const before = p.read('a', 900);
  await m.prepare(150);
  expect(entry.read('a', 150).x).toBe(shown);
  expect(p.read('a', 900)).toEqual(before);
  m.close();
});

it('reports a dropped mix as free while a sibling holds the transport', () => {
  const t = transport(taped);
  const one = mix<Part, Pose>(K, { transport: t });
  const two = mix<Part, Pose>(K, { transport: t });
  const h = entryOf(one).hold();
  try {
    expect(entryOf(two).held).toBe(true);
    t.drop(two);
    expect(entryOf(two).held).toBe(false);
    expect(entryOf(one).held).toBe(true);
  } finally {
    h.free();
  }
});

it.each(['plot', 'place'])('reports the ball of an around weight before and after %s', (index) => {
  const m = mix<Part, Pose>(K);
  const other = mix<Part, Pose>(K);
  const ball = { x: 0, r: 10 };
  const own = m.cue({ patch: clock, weight: m.around(ball) });
  const foreign = m.cue({ patch: clock, weight: other.around(ball) });
  expect(entryOf(m).voice(foreign)?.within).toBeUndefined();
  expect(entryOf(m).voice(own)?.within).toEqual(ball);
  if (index === 'plot') m.plot([a], new Float64Array([0, 0]));
  else m.place(a);
  expect(entryOf(m).voice(own)?.within).toEqual(ball);
  expect(entryOf(m).voice(foreign)?.within).toBeUndefined();
});

it('records each read’s sample time when a grid changes within a visit', () => {
  const m = mix<Part, Pose>(K, { grid: 100 });
  m.cue({ patch: clock, start: 0 });
  const received: WatchedFrame<Part, Pose>[] = [];
  const stop = entryOf(m).watch((f) => received.push(f));
  m.sync(0);
  m.sync(130);
  m.probe(a);
  m.grid = 25;
  m.pull([a], { x: new Float64Array(1) });
  m.sync(160);
  stop();
  expect(received[0]).toMatchObject({
    now: 100,
    probed: [{ sampled: 100 }],
    pulled: [{ sampled: 130 }],
  });
});

it('lists the subjects the voice retained when the caller reuses its array', () => {
  const m = mix<Part, Pose>(K);
  const subjects = [a];
  m.cue({ patch: clock, subjects });
  subjects[0] = { id: 'b' };
  expect(entryOf(m).subjects()).toEqual([a]);
  expect(entryOf(m).knows?.(a)).toBe(true);
});

it('forgets a subject dropped before the first sync', () => {
  const m = mix<Part, Pose>(K);
  m.probe(a);
  expect(entryOf(m).knows?.(a)).toBe(true);
  m.drop(a);
  expect(entryOf(m).knows?.(a)).toBe(false);
});

it('leaves no retained projection after a resident historical read', () => {
  const m = mix<Part, Pose>(K, taped);
  m.cue({ patch: clock, start: 0 });
  m.sync(0);
  m.sync(100);
  expect(entryOf(m).read(a, 50).x).toBeCloseTo(50);
  expect((m as Mixer<Part, Pose>).transport.outstanding).toBeNull();
});

it.each([0, 25])('uses the stopped sample when replay drops a mix with grid %s', (grid) => {
  const t = transport(taped);
  const m = mix<Part, Pose>(K, { transport: t, grid });
  mix<Part, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(16);
  t.sync(48);
  t.drop(m);
  t.sync(100);
  t.seek(16);
  const entry = entryOf(m);
  expect(entry.sampledAt?.(96)).toBeCloseTo(entry.read(a, 96).x);
});

it.each([0, 25])('uses the stopped sample when replay drops a mix with grid %s', (grid) => {
  const t = transport(taped);
  const m = mix<Part, Pose>(K, { transport: t, grid });
  mix<Part, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(16);
  t.sync(48);
  t.drop(m);
  t.sync(100);
  t.seek(16);
  const entry = entryOf(m);
  expect(entry.sampledAt?.(96)).toBeCloseTo(entry.read(a, 96).x);
});

it('samples a dropped mix’s historical grid before the grid it stopped with', () => {
  const t = transport(taped);
  const m = mix<Part, Pose>(K, { transport: t });
  mix<Part, Pose>(K, { transport: t });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(500);
  mix<Part, Pose>(K, { transport: t });
  t.sync(600);
  t.seek(200);
  m.grid = 25;
  t.sync(650);
  t.drop(m);
  t.sync(660);
  expect(m.grid).toBe(25);
  const e = entryOf(m);
  expect(e.sampledAt?.(210)).toBe(210);
  expect(e.read(a, 210).x).toBeCloseTo(210);
});
