import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { input, level } from '../../../src/engine/mix/signals/signals.js';
import { crossingWith } from '../../../src/engine/time/clock.js';
import { endReached, passReturn } from '../../../src/engine/time/map.js';
import { clockAt } from '../../../src/engine/time/origin.js';
import { clockOf } from '../../../src/engine/time/span-clock.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Handle, MixOptions, OwnerHandle } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';
import { a, b, clock, drift, K, type Part, type Pose, ramp, ten, x } from '../../owner-fixtures.js';

describe('mix.owns', () => {
  it('places a child on the owner’s clock, in ms from when the owner starts', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const intro = m.owns({ start: 1000 });
    m.cue({ patch: clock, owner: intro, start: 200 });
    expect(x(m, 1100)).toBe(0);
    expect(x(m, 1300)).toBe(100);
    expect(x(m, 1500)).toBe(300);
  });

  it('starts a child with no start where the owner’s clock is when it is cued', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const intro = m.owns({});
    m.sync(400);
    m.cue({ patch: clock, owner: intro });
    expect(x(m, 400)).toBe(0);
    expect(x(m, 650)).toBe(250);
  });

  it('resolves a bare name in a child’s anchor among its siblings', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: ramp, loop: false, name: 'slide', start: 0 });
    const intro = m.owns({ start: 500 });
    m.cue({ patch: ramp, loop: false, name: 'slide', owner: intro, start: 0 });
    const glow = m.cue({ patch: clock, owner: intro, anchor: { start: { after: 'slide' } } });
    m.sync(300);
    expect(glow.state).toBe('pending');
    // The sibling ends at its owner's 100 ms, so mix 600; the root voice named slide ended at 100.
    expect(x(m, 650)).toBe(50);
    expect(m.marks(0, 2000).find((k) => k.voice === glow.id && k.mark === 'start')?.timestamp).toBe(
      600,
    );
  });

  it('multiplies its rate and ramp into each child’s own, nested owners included', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const outer = m.owns({ rate: 0.5 });
    const inner = m.owns({ owner: outer, rate: 0.5 });
    m.cue({ patch: clock, owner: inner, rate: 2 });
    expect(x(m, 400)).toBeCloseTo(200);
    outer.rate = 2;
    expect(x(m, 600)).toBeCloseTo(600);
    expect(inner.owner).toBe(outer);
    expect(outer.owner).toBeUndefined();

    // A ramp on the owner reads as a ramp on the child would.
    const n = mix<Part, Pose>(K);
    const p = mix<Part, Pose>(K);
    n.sync(0);
    p.sync(0);
    const o = n.owns({});
    n.cue({ patch: clock, owner: o });
    const plain = p.cue({ patch: clock });
    o.ramp(0, 400);
    plain.ramp(0, 400);
    for (const t of [100, 250, 400, 700]) expect(x(n, t)).toBeCloseTo(x(p, t), 9);
  });

  it("moves its children with a seek, and with state: 'keep' leaves their state where it is", () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    const c = m.cue({ patch: clock, owner: o, subjects: [a] });
    const d = m.cue({ patch: drift(), owner: o, subjects: [b] });
    expect(x(m, 100)).toBe(100);
    const before = x(m, 100, b);
    expect(o.seek(1000, { state: 'keep' })).toBe('held');
    expect(x(m, 100)).toBe(1000);
    expect(x(m, 100, b)).toBe(before);
    expect(x(m, 150)).toBe(1050);
    expect(c.state).toBe('live');
    expect(d.state).toBe('live');
  });

  it('leaves a child pending when a backward owner seeks to its exact start', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    const child = m.cue({ owner, patch: clock, start: 500 });
    owner.rate = -1;
    owner.seek(500);
    expect(child.state).toBe('pending');
    m.close();
  });

  it('rebuilds its children’s state with a seek', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    m.cue({ patch: drift(), owner: o, subjects: [b] });
    x(m, 100, b);
    expect(o.seek(1000)).toBe('stepped');
    // Fresh state, caught up over the child's 1000 ms in one step, which lands on 50.
    expect(x(m, 100, b)).toBe(50);
  });

  it('reports held when a fixed-step child seek rebuilds under an input weight', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const input = level<Part>(0.5);
    const owner = m.owns({ weight: input });
    const child = m.cue({
      owner,
      stepMs: 10,
      patch: patch<Part, Pose, { x: number }>(
        500,
        (_p, _s, setting) => ({
          x: setting.state.x,
        }),
        {
          writes: ['x'],
          state: () => ({ x: 0 }),
          step: (state, _dt, _subject, setting) => {
            state.x += setting.weight;
          },
        },
      ),
    });
    x(m, 100);
    input.set(0.25);
    expect(child.seek(200)).toBe('held');
    m.close();
  });

  it('multiplies its weight, a number or a signal, and its fade into each child’s', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    let reads = 0;
    const o = m.owns({
      weight: (s) => {
        reads++;
        return s.id === 'a' ? 0.5 : 0.25;
      },
      fade: { out: 100 },
    });
    m.cue({ patch: ten, owner: o, weight: 0.8 });
    m.sync(10);
    expect(m.probe(a).y).toBeCloseTo(4);
    expect(o.weightOf(b)).toBe(0);
    expect(reads).toBe(1);
    expect(m.probe(b).y).toBeCloseTo(2);
    expect(o.weightOf(a)).toBeCloseTo(0.5);
    o.fade();
    m.sync(60);
    expect(m.probe(a).y).toBeCloseTo(2);

    const n = mix<Part, Pose>(K);
    n.sync(0);
    const p = n.owns({ weight: 0.5 });
    n.cue({ patch: ten, owner: p });
    n.sync(1);
    expect(n.probe(a).y).toBeCloseTo(5);
    p.weight = 0.2;
    expect(p.weightOf(a)).toBeCloseTo(0.5);
    expect(p.weightOf(b)).toBe(0);
    n.sync(2);
    expect(n.probe(a).y).toBeCloseTo(2);
    expect(p.weightOf(a)).toBeCloseTo(0.2);
  });

  it('gives its hold to each child that has none of its own', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ freeze: 'after' });
    const held = m.cue({ patch: ramp, loop: false, owner: o });
    const own = m.cue({ patch: ramp, loop: false, owner: o, freeze: 'before', subjects: [b] });
    m.sync(300);
    expect(held.state).toBe('frozen');
    expect(m.probe(a).y).toBe(10);
    expect(own.state).toBe('done');
    expect(o.state).toBe('live');
    o.fade({ over: 0 });
    expect(held.state).toBe('done');
  });

  it('is played once every child has played, and leaves with its last child', async () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    m.sync(0);
    const o = m.owns({});
    const first = m.cue({ patch: ramp, loop: false, owner: o });
    const second = m.cue({ patch: ramp, loop: 2, owner: o });
    let played: boolean | undefined;
    void o.played.then((p) => {
      played = p;
    });
    m.sync(150);
    await Promise.resolve();
    // Under history it stays with its owner, quiet, until the owner leaves.
    expect(first.state).toBe('live');
    expect(await first.played).toBe(true);
    expect(played).toBeUndefined();
    m.sync(250);
    await o.done;
    expect([first.state, second.state]).toEqual(['done', 'done']);
    expect(o.state).toBe('done');
    expect(played).toBe(true);
    expect(m.marks(0, 1000).find((k) => k.voice === o.id && k.mark === 'end')?.timestamp).toBe(200);
  });

  it.each([false, true])(
    'lists its out and end at its last child’s end while it plays, and its coast once it left, history %s',
    (kept) => {
      const m = mix<Part, Pose>(K, kept ? { history: { ms: 1000 } } : {});
      m.sync(0);
      const o = m.owns({ fade: { out: 100 } });
      m.cue({ patch: ramp, loop: false, owner: o, start: 150 });
      const marks = () =>
        m
          .marks(0, 1000)
          .filter((k) => k.voice === o.id)
          .map((k) => [k.mark, k.timestamp]);
      // It leaves with its last child, so over none of its own fade out.
      const all = [
        ['start', 0],
        ['in', 0],
        ['coast', 250],
        ['out', 250],
        ['end', 250],
      ];
      m.sync(100);
      expect(marks()).toEqual(all);
      // A voice that left is listed only within history's reach, an owner as any other.
      m.sync(300);
      expect(marks()).toEqual(kept ? all : []);
    },
  );

  it('keeps its coast through a seek back past a child that left', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    m.sync(0);
    const o = m.owns({});
    m.cue({ patch: ramp, loop: false, owner: o, start: 0 });
    const late = m.cue({ patch: ramp, loop: false, owner: o, start: 50, fade: { out: 100 } });
    const coast = () => m.marks(0, 1000).find((k) => k.voice === o.id && k.mark === 'coast');
    m.sync(110);
    m.sync(120);
    expect(coast()?.timestamp).toBe(150);
    // Faded before its pass ends, the second child leaves the owner with no coast at all.
    late.fade();
    m.sync(250);
    expect(o.state).toBe('done');
    expect(coast()).toBeUndefined();
    // Marks are on the host clock, which the seek leaves at 250 as the mix's goes back to 110.
    m.seek(110);
    expect(coast()?.timestamp).toBe(150 + 140);
    // The fade made again takes it away again.
    m.sync(400);
    expect(late.state).toBe('done');
    expect(coast()).toBeUndefined();
  });

  it('has its out and end booked ahead, as a voice’s are', () => {
    const m = mix<Part, Pose>(K);
    let host = 0;
    const took: unknown[] = [];
    m.sync(0);
    const o = m.owns({});
    m.cue({ patch: ramp, loop: false, owner: o, start: 150 });
    m.book({
      clock: () => host,
      ahead: 100,
      late: Number.POSITIVE_INFINITY,
      take(item, when, lateBy) {
        if (!('hit' in item) && item.voice === o.id && item.mark !== 'start' && item.mark !== 'in')
          took.push([item.mark, when, lateBy]);
        return undefined;
      },
    });
    for (const t of [100, 200, 300]) {
      host = t;
      m.sync(t);
    }
    expect(took).toEqual([
      ['coast', 250, 0],
      ['out', 250, 0],
      ['end', 250, 0],
    ]);
  });

  it('lists no out or end while a child’s end is unknown', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({});
    m.cue({ patch: ramp, loop: false, owner: o });
    m.cue({ patch: ramp, loop: true, owner: o });
    expect(
      m
        .marks(0, 5000)
        .filter((k) => k.voice === o.id)
        .map((k) => k.mark),
    ).toEqual(['start', 'in']);
  });

  it('takes its children with it when its fade ends, and plays false', async () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ fade: { out: 100 } });
    const c = m.cue({ patch: ten, owner: o });
    o.fade();
    m.sync(100);
    expect(c.state).toBe('done');
    expect(o.state).toBe('done');
    expect(await o.played).toBe(false);
    expect(m.live).toBe(false);
  });

  it('refuses a loop, and a handle that is not an owner on this mix', () => {
    const m = mix<Part, Pose>(K);
    expect(() => m.owns({ loop: true } as never)).toThrow(/loop/);
    const voice = m.cue({ patch: ten });
    // @ts-expect-error ordinary handles are also refused at runtime
    expect(() => m.cue({ patch: ten, owner: voice })).toThrow(/owner/);
    const other = mix<Part, Pose>(K).owns({});
    expect(() => m.cue({ patch: ten, owner: other })).toThrow(/owner/);
    const o = m.owns({});
    o.fade({ over: 0 });
    expect(() => m.cue({ patch: ten, owner: o })).toThrow(/left/);
    const p = m.owns({});
    // @ts-expect-error owners only support whole-owner fades
    expect(() => p.fade({ subject: a })).toThrow(/whole/);
  });

  it('lists owners and children alike in voices', () => {
    const m = mix<Part, Pose>(K);
    const o = m.owns({ tags: ['t'] });
    const c = m.cue({ patch: ten, owner: o, tags: ['t'] });
    expect(m.voices('t')).toEqual([o, c]);
  });

  it('maps a child’s marks to the host clock through its owners, and lists none while one is unfixed', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const o = m.owns({ start: 1000, rate: 0.5 });
    const c = m.cue({ patch: ramp, loop: false, owner: o, start: 100 });
    const at = (mark: string) =>
      m.marks(0, 5000).find((k) => k.voice === c.id && k.mark === mark)?.timestamp;
    expect(at('start')).toBe(1200);
    expect(at('end')).toBe(1400);
    const w = m.owns({ anchor: { start: { with: 'never' } } });
    const d = m.cue({ patch: ramp, loop: false, owner: w, start: 0 });
    expect(m.marks(0, 5000).some((k) => k.voice === d.id)).toBe(false);
  });

  it('reads back and ahead through an owner’s changes as the live mix played them', () => {
    const frames = [0, 50, 100, 150, 200, 250, 300, 350, 400];
    const m = mix<Part, Pose>(K, { history: { ms: 1000 } });
    const live = new Map<number, Pose>();
    let o: OwnerHandle<Part> | undefined;
    for (const t of frames) {
      m.sync(t);
      if (t === 0) {
        o = m.owns({ fade: { out: 200 } });
        m.cue({ patch: clock, owner: o });
        m.cue({ patch: ten, owner: o });
      }
      // A change between frames shows from the next one, live and read back alike.
      live.set(t, { ...m.probe(a) });
      if (t === 100) (o as Handle<Part>).rate = 0.5;
      if (t === 150) (o as Handle<Part>).seek(20);
      if (t === 200) (o as Handle<Part>).weight = 0.5;
      if (t === 250) (o as Handle<Part>).fade();
    }
    for (const t of frames.slice(0, -1)) {
      const back = m.project(t).probe(a);
      expect(back.x).toBeCloseTo((live.get(t) as Pose).x, 9);
      expect(back.y).toBeCloseTo((live.get(t) as Pose).y, 9);
    }

    const n = mix<Part, Pose>(K);
    n.sync(0);
    const p = n.owns({ rate: 0.5, fade: { out: 200 } });
    n.cue({ patch: clock, owner: p });
    n.sync(100);
    p.fade();
    const ahead = n.project(200).probe(a);
    n.sync(200);
    expect(ahead).toEqual(n.probe(a));
  });

  for (const lanes of [true, false])
    it(`starts a staggered child where its owner’s clock reaches it after standing still, rate 0 written twice${lanes ? '' : ', without lanes'}`, () => {
      // x counts the ms a subject has been stepped, so it shows where its record began.
      const steps = patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
        writes: ['x'],
        state: () => ({ x: 0 }),
        step: (s, dt) => {
          s.x += dt;
        },
      });
      const run = (again: boolean) => {
        const m = mix<Part, Pose>(K, { lanes });
        m.sync(0);
        const o = m.owns({ rate: 2 });
        m.cue({ patch: steps, owner: o, stagger: (p) => (p === b ? 160 : 0), subjects: [a, b] });
        const out: number[] = [];
        for (let t = 0; t <= 320; t += 16) {
          m.sync(t);
          if (t === 64) o.rate = 0;
          if (t === 208) {
            if (again) o.rate = 0;
            o.rate = 2;
          }
          out.push(m.probe(b).x);
        }
        return out;
      };
      const once = run(false);
      // The owner reads 128 from 64 to 208, so 160 at 224, where b starts.
      expect(once.at(-1)).toBe(320 - 224);
      expect(run(true)).toEqual(once);
    });

  it('gives lanes the same poses as the general path', () => {
    const scene = (opts: MixOptions) => {
      const m = mix<Part, Pose>(K, opts);
      const out: number[] = [];
      m.sync(0);
      const o = m.owns({ rate: 0.75, fade: { in: 120, out: 80 } });
      const inner = m.owns({ owner: o, start: 30, weight: 0.6 });
      m.cue({ patch: ramp, owner: o, stagger: (s) => (s.id === 'a' ? 0 : 40) });
      m.cue({ patch: clock, owner: inner, fade: { in: 50 } });
      for (let t = 0; t <= 600; t += 16) {
        m.sync(t);
        if (t === 160) o.ramp(1.5, 100);
        if (t === 320) inner.seek(10);
        if (t === 480) o.fade();
        for (const s of [a, b]) {
          const pose = m.probe(s);
          out.push(pose.x, pose.y);
        }
      }
      return out;
    };
    expect(scene({})).toEqual(scene({ lanes: false }));
  });
});

// docs/schema.html, Score: a child's marks are on the mix clock, where its owner's clock puts them.
describe("an owned voice's start mark", () => {
  const hold = (ms: number) => patch<Part, Pose>(ms, () => ({ y: 1 }), { writes: ['y'] });
  const startMark = (m: ReturnType<typeof mix<Part, Pose>>, id: number) =>
    m.marks(-10_000, 10_000).find((k) => k.voice === id && k.mark === 'start')?.timestamp;

  it('has none where a paused clock below a clock running back never reaches it', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const outer = m.owns({ rate: 0 });
    const mid = m.owns({ owner: outer, rate: -1 });
    const inner = m.owns({ owner: mid, rate: 0 });
    const child = m.cue({ owner: inner, patch: hold(100), loop: false, start: 100 });
    m.sync(10);
    expect(startMark(m, child.id)).toBeUndefined();
  });
});

// docs/schema.html, MixOptions.history: without history nothing seeks back, so nothing behind now is kept.
describe('a long-lived owner', () => {
  const hold = (ms: number) => patch<Part, Pose>(ms, () => ({ y: 1 }), { writes: ['y'] });

  it('keeps no more than the latest coast of its finished children, without history', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: hold(100), loop: true });
    for (let t = 20; t <= 400; t += 20) {
      m.cue({ owner, patch: hold(10), loop: false });
      m.sync(t);
    }
    const voice = (
      m as unknown as { cued: { id: number; holding: { coasts: number[] } | null }[] }
    ).cued.find((v) => v.id === owner.id);
    expect(voice?.holding?.coasts.length).toBe(2);
  });
});

it('fits only the remaining duration of a child with an initial seek', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const span = m.span({ duration: 800 });
  const timed = patch<Part, Pose>(1000, (_p, _s, setting) => ({ x: setting.elapsed }), {
    writes: ['x'],
  });
  const child = m.cue({ patch: timed, owner: span, seek: 250 });
  expect(child.elapsed).toBe(250);
  expect(x(m, 0)).toBe(250);
  expect(x(m, 100)).toBe(350);
});

it('owners reject subject-specific and at-rest fades', () => {
  const m = mix<Part, Pose>(K);
  const owner = m.owns({});
  // @ts-expect-error owner fades apply to the whole owner
  expect(() => owner.fade({ subject: a })).toThrow(/owner fades as a whole/);
  // @ts-expect-error owners do not fade at rest
  expect(() => owner.fade({ at: 'rest' })).toThrow(/owner fades as a whole/);
});

it('schedules a whole-voice fade, and refuses one whose subject is undefined', () => {
  const m = mix<Part, Pose>(K);
  const h = m.cue({ patch: ten, loop: true });
  m.sync(0);
  expect(m.probe(a).y).toBe(10);
  expect(() => h.fade({ subject: undefined, at: 100, over: 100 })).toThrow(/subject is undefined/);
  h.fade({ at: 100, over: 100 });
  m.sync(150);
  expect(m.probe(a).y).toBe(5);
});

it('restores kept owner weight state after a mix seek', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 500, every: 1, tape } });
  const memory = {};
  const o = m.owns({ weight: (_subject, s) => ++s.keep(memory, () => ({ count: 0 })).count / 10 });
  m.cue({ patch: ten, owner: o, loop: true });
  for (let f = 0; f <= 30; f += 10) {
    m.sync(f);
    expect(m.probe(a).y).toBe(1 + f / 10);
  }
  m.seek(10);
  expect(m.probe(a).y).toBe(3);
});

it('includes a rewind of an owner in the child motion history horizon', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 100, tape } });
  m.sync(0);
  const o = m.owns({ seek: 300 });
  m.cue({ patch: ten, owner: o, loop: true });
  m.sync(40);
  o.seek(80);
  m.sync(100);
  const raw = m as Mixer<Part, Pose>;
  const child = raw.cued.find((voice) => voice.owner !== null);
  expect(child).toBeDefined();
  expect(raw.horizonFor(child as NonNullable<typeof child>, 0, 100)).toBeLessThan(0);
});

it('leaves a new child pending at the exact start on a backward owner clock', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ seek: 100, rate: -1 });
  const child = m.cue({ owner, patch: clock, start: 100 });
  expect(child.state).toBe('pending');
});

it('starts a child fade at the crossing of an owner that began backward', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ seek: 300, rate: -1 });
  m.cue({ owner, patch: ten, start: 350, fade: { in: 100 } });
  m.sync(50);
  owner.rate = 1;
  m.sync(150);
  expect(m.probe(a).y).toBe(0);
  m.sync(200);
  expect(m.probe(a).y).toBe(5);
});

it('keeps the cue time of a child added while its owner was paused', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.sync(100);
  owner.rate = 0;
  m.sync(200);
  m.cue({ owner, patch: ten, fade: { in: 400 } });
  m.sync(300);
  owner.rate = 1;
  expect(m.probe({ id: 'new' }).y).toBe(2.5);
});

it('starts at the held time on a backward owner remap plateau', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({
    remap: {
      window: [0, 400],
      length: 400,
      curve: (u) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2),
    },
  });
  m.sync(250);
  owner.rate = -1;
  m.sync(260);
  const child = m.cue({ patch: clock, owner, start: 100 });
  m.sync(270);
  expect(child.state).toBe('live');
});

it('starts a child on a backward owner remap plateau after its sibling leaves', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ remap: plateau });
  const first = m.cue({ patch: counted(80), owner, loop: false });
  const child = m.cue({ patch: clock, owner, start: 100 });
  m.sync(50);
  // Its clock turns at 150, on the plateau, between the two frames.
  owner.ramp(-1, 400);
  m.sync(300);
  expect(first.state).toBe('done');
  expect(owner.state).toBe('live');
  expect(child.state).toBe('live');
});

it.each([false, true])('keeps an unresolved child on a backward clock (history: %s)', (history) => {
  const t = transport(history ? { history: { ms: 1000, tape } } : {});
  const m = mix<Part, Pose>(K, { transport: t });
  const other = mix<Part, Pose>(K, { transport: t });
  t.sync(0);
  const owner = m.owns({});
  const sibling = m.cue({ owner, patch: clock });
  const child = m.cue({
    owner,
    patch: clock,
    anchor: { start: { with: { name: 'go', score: 's' } } },
  });
  t.sync(200);
  owner.rate = -1;
  sibling.fade({ over: 0 });
  t.sync(210);
  expect(child.state).toBe('pending');
  other.announce('go', { at: 280, score: 's' });
  t.sync(260);
  expect(child.state).toBe('live');
});

it('keeps an unresolved start while its owner is scheduled to reopen', () => {
  const t = transport();
  const m = mix<Part, Pose>(K, { transport: t });
  const other = mix<Part, Pose>(K, { transport: t });
  t.sync(0);
  const owner = m.owns({});
  const sibling = m.cue({ owner, patch: clock });
  const child = m.cue({
    owner,
    patch: clock,
    anchor: { start: { with: { name: 'go', score: 's' } } },
  });
  t.sync(50);
  owner.rate = -1;
  owner.ramp(1, 400);
  sibling.fade({ over: 0 });
  t.sync(200);
  expect([owner.state, child.state]).toEqual(['live', 'pending']);
  other.announce('go', { at: 450, score: 's' });
  t.sync(460);
  expect(child.state).toBe('live');
});

it.each([410, 450])(
  'dates an unstarted child’s exit at a remapped opening, read at %i',
  (frame) => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({ remap: { window: [100, 500], length: 400 } });
    m.cue({ patch: clock, owner, start: 100, freeze: 'before' });
    const child = m.cue({ patch: clock, owner, start: 400 });
    const voice = m.cued.find((v) => v.id === child.id);
    m.sync(200);
    owner.rate = -1;
    m.sync(frame);
    expect(voice?.doneAt).toBe(400);
  },
);

it('keeps a waiting child during a backward remap plateau at zero', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({
    remap: { window: [0, 400], length: 400, curve: (u) => Math.max(0, (4 * u - 1) / 3) },
  });
  m.cue({ patch: clock, owner, loop: true });
  const child = m.cue({ patch: clock, owner, start: 50 });
  m.sync(60);
  owner.rate = -1;
  m.sync(70);
  expect(child.state).toBe('pending');
  owner.rate = 1;
  m.sync(220);
  expect(child.state).toBe('live');
});

it('keeps a child cued below remapped zero until its owner actually closes', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({ remap: { window: [-100, 300], length: 400 } });
  m.cue({ patch: clock, owner, start: -100, freeze: 'before' });
  m.sync(200);
  owner.rate = -1;
  m.sync(350);
  const child = m.cue({ patch: clock, owner, start: 100 });
  const voice = m.cued.find((v) => v.id === child.id);
  m.sync(375);
  expect(child.state).toBe('pending');
  m.sync(450);
  expect(voice?.doneAt).toBe(400);
});

it.each([300, 350])(
  'dates a pending owner’s fade from its first eligible crossing (cue at %i)',
  (cuedAt) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const outer = m.owns({});
    m.cue({ owner: outer, patch: clock, freeze: 'before' });
    m.sync(200);
    outer.rate = -1;
    m.sync(cuedAt);
    const inner = m.owns({ owner: outer, start: 100, fade: { in: 100 } });
    m.cue({ owner: inner, patch: ten });
    m.sync(350);
    outer.rate = 1;
    m.sync(400);
    expect(inner.state).toBe('live');
    expect(m.probe(a).y).toBe(0);
    m.sync(450);
    expect(m.probe(a).y).toBeCloseTo(5);
  },
);

it('keeps a quiet child for its owner’s scheduled turn', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(50), loop: false });
  owner.ramp(-1, 400);
  m.sync(100);
  expect(child.state).toBe('live');
  expect(m.project(350).probe(a).x).toBeGreaterThan(0);
  m.sync(350);
  expect(m.probe(a).x).toBeGreaterThan(0);
});

it('keeps a quiet child while the reversing owner crosses a plateau', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({ remap: plateau });
  const child = m.cue({ owner, patch: counted(50), loop: false });
  const sibling = m.cue({ owner, patch: clock });
  m.sync(250);
  owner.rate = -1;
  sibling.fade({ over: 0 });
  m.sync(470);
  expect(child.state).toBe('live');
  expect(m.probe(a).x).toBeGreaterThan(0);
});

it('keeps a quiet child whose clock runs forward toward its start', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({
    owner,
    patch: patch<Part, Pose>(1000, () => ({ y: 10 }), { writes: ['y'] }),
    loop: false,
    start: 100,
  });
  const sibling = m.cue({ owner, patch: clock });
  m.sync(150);
  owner.rate = -1;
  m.sync(220);
  owner.rate = 1;
  sibling.fade({ over: 0 });
  m.sync(250);
  expect(child.state).toBe('live');
  expect(m.probe(a).y).toBeGreaterThan(0);
});

it('releases an owner when its last quiet child’s ramp turns short', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(100), loop: false });
  const sibling = m.cue({ owner, patch: clock });
  m.sync(150);
  child.rate = -1;
  child.ramp(1, 80);
  m.sync(160);
  sibling.fade({ over: 0 });
  m.sync(250);
  expect(owner.state).toBe('done');
});

it('releases an owner when a clock write cancels its quiet child’s return', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: counted(50), loop: false });
  owner.ramp(-1, 400);
  m.sync(100);
  expect(owner.state).toBe('live');
  owner.rate = 1;
  expect(owner.state).toBe('done');
});

it('replaces a later rate after writing at a restored owner anchor', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ patch: clock, owner });
  m.sync(100);
  child.rate = 2;
  m.sync(200);
  child.rate = 3;
  m.sync(250);
  owner.rate = -1;
  m.sync(400);
  expect(child.rate).toBe(2);
  child.rate = 4;
  owner.rate = 1;
  m.sync(510);
  expect(child.rate).toBe(4);
  expect(m.probe(a).x).toBe(540);
});

it('steps a frozen state to its second end crossing', () => {
  const m = mix<Part, Pose>(K);
  const child = patch<Part, Pose, { x: number }>(100, (_u, _s, h) => ({ x: h.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
  });
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: child, freeze: 'after', owner });
  m.probe(a);
  m.sync(120);
  expect(m.probe(a).x).toBe(100);
  owner.rate = -1;
  m.sync(160);
  const inside = m.probe(a).x;
  owner.rate = 1;
  m.sync(200);
  expect(m.probe(a).x).toBe(inside + 20);
});

const counted = (ms: number) =>
  patch<Part, Pose, { time: number }>(ms, (_u, _s, h) => ({ x: h.state.time }), {
    writes: ['x'],
    state: () => ({ time: 0 }),
    step: (s, dt) => {
      s.time += dt;
    },
  });

it('keeps a nested fade origin when the outer clock compacts its rate writes', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, start: 100, fade: { in: 1000 } });
  m.cue({ owner: inner, patch: ten });
  m.sync(200);
  expect(m.probe(a).y).toBeCloseTo(1);
  for (let t = 201; t <= 480; t++) {
    m.sync(t);
    outer.rate = t % 2 ? 2 : 3;
  }
  expect(m.probe(a).y).toBeCloseTo(3.8);
});

it('steps a frozen stagger to the crossing before its owner changed reverse speed', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: counted(400), freeze: 'before', stagger: () => 60 });
  x(m, 100);
  owner.rate = -1;
  expect(x(m, 110)).toBeCloseTo(50);
  m.sync(160);
  owner.rate = -2;
  expect(m.probe(a).x).toBeCloseTo(80);
});

it('steps a frozen child to the backward crossing even when its owner has paused', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: counted(400), start: 100, freeze: 'before' });
  x(m, 100);
  x(m, 200);
  owner.rate = -1;
  expect(x(m, 250)).toBeCloseTo(150);
  m.sync(325);
  owner.rate = 0;
  expect(m.probe(a).x).toBeCloseTo(200);
});

it('steps a frozen child to its owner’s keep-state seek past the end', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: counted(200), freeze: 'after' });
  m.probe(a);
  expect(x(m, 50)).toBe(50);
  m.sync(100);
  owner.seek(1000, { state: 'keep' });
  expect(m.probe(a).x).toBe(100);
});

it('keeps the date a start played at the near edge of a remap plateau as its owner turns back', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({
    remap: {
      window: [0, 400],
      length: 400,
      curve: (u) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2),
    },
  });
  const child = m.cue({ owner, patch: ramp, start: 100, freeze: 'both' });
  m.sync(400);
  owner.rate = -1;
  const mark = m.marks(0, 800).find((mark) => mark.voice === child.id && mark.mark === 'start');
  expect(mark?.timestamp).toBeCloseTo(100);
});

it('keeps an owned ramp on both sides of its remembered turn', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: clock });
  m.sync(100);
  child.ramp(-1, 100);
  expect(x(m, 175)).toBeCloseTo(118.75);
  owner.rate = -1;
  expect(x(m, 225)).toBeCloseTo(118.75);
  owner.rate = 1;
  expect(x(m, 275)).toBeCloseTo(118.75);
  expect(x(m, 300)).toBeCloseTo(100);
});

const plateau = {
  window: [0, 400] as [number, number],
  length: 400,
  curve: (u: number) => (u < 0.25 ? u : u < 0.75 ? 0.25 : 3 * u - 2),
};

it('finds the backward crossing after a ramp turns from forward', () => {
  expect(
    crossingWith(
      { anchorNow: 0, anchorElapsed: 100, rate: -1, ramp: { from: 1, to: -1, over: 400 } },
      150,
      -1,
    ),
  ).toBeCloseTo(200 + Math.sqrt(20_000));
});

it('finds the forward recrossing of an owned end on the second leg of the ramp', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(100), freeze: 'after' });
  x(m, 150);
  child.rate = -1;
  child.ramp(1, 400);
  const voice = m.cued.find((v) => v.id === child.id);
  if (voice === undefined) throw new Error('missing child');
  expect(endReached(voice, 100, 510)).toBeCloseTo(350 + Math.sqrt(20_000));
});

it('lists the reachable edge of a plateau on the first leg of an owner ramp', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ remap: plateau, seek: 350, rate: -1 });
  const child = m.cue({ owner, patch: ramp, start: 100, freeze: 'both' });
  owner.ramp(1, 400);
  const mark = m.marks(0, 100).find((mark) => mark.voice === child.id && mark.mark === 'start');
  expect(mark?.timestamp).toBeCloseTo(200 - Math.sqrt(20_000));
});

it('does not show a leaf with a flat remap while its turning clock approaches its last pass', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const child = m.cue({
    patch: ramp,
    rate: -1,
    seek: 200,
    loop: false,
    remap: { window: [50, 50], length: 100 },
  });
  child.ramp(1, 400);
  m.sync(20);
  expect(m.probe(a).y).toBe(0);
});

it('freezes a child as its owner, run back, leaves the plateau that holds it at its end', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ remap: { ...plateau, window: [0, 200] } });
  m.cue({ owner, patch: counted(100), seek: 150, rate: -1, freeze: 'after' });
  const before = x(m, 350);
  owner.rate = -1;
  // Held from 400 to 600, it steps till then however seldom it is read.
  expect(x(m, 650)).toBeCloseTo(before + 250);
});

it('steps through the time an owner held its child at the stagger edge', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: counted(400), freeze: 'before', stagger: () => 100 });
  m.sync(100);
  owner.rate = 0;
  const before = m.probe(a).x;
  m.sync(150);
  owner.rate = -1;
  expect(x(m, 175)).toBeCloseTo(before + 50);
});

it('refits a span from its historical clock when a child fade is backdated', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const span = m.span({ duration: 1000 });
  const first = m.cue({ owner: span, patch: counted(400), loop: false });
  const next = m.cue({ owner: span, patch: counted(400), loop: false });
  m.sync(200);
  span.rate = 2;
  first.fade({ at: 150, over: 0 });
  const voice = m.cued.find((v) => v.id === span.id);
  if (voice === undefined) throw new Error('missing span');
  expect(clockOf(voice, 150, true)).toBe(150);
  const mark = m.marks(0, 1000).find((mark) => mark.voice === next.id && mark.mark === 'start');
  expect(mark?.timestamp).toBe(175);
});

it('refits a nested span by none of the clocks written after the fade it refits for', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const outer = m.owns({});
  const span = m.span({ owner: outer, duration: 1000 });
  const first = m.cue({ owner: span, patch: counted(400), loop: false });
  m.cue({ owner: span, patch: counted(400), loop: false });
  m.sync(300);
  outer.rate = -1;
  m.sync(400);
  span.rate = 2;
  const voice = m.cued.find((v) => v.id === span.id);
  if (voice === undefined) throw new Error('missing span');
  expect(first.state).toBe('live');
  expect(clockOf(voice, 250, true)).toBe(250);
  expect(clockOf(voice, 350, true)).toBe(250);
});

it.each([100, 101])('keeps a frozen state when seeking to elapsed %s without rebuilding', (at) => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const child = m.cue({ patch: counted(100), freeze: 'after' });
  m.probe(a);
  expect(x(m, 150)).toBe(100);
  child.seek(at, { state: 'keep' });
  expect(x(m, 160)).toBe(100);
});

it('resolves a past mark on the owner clock that actually read it', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.cue({ patch: clock, name: 'lead', score: 's', start: 80 });
  m.sync(100);
  owner.rate = 2;
  const child = m.cue({
    owner,
    patch: clock,
    anchor: { start: { with: { name: 'lead', score: 's' }, by: 100 } },
  });
  const mark = m.marks(100, 250).find((mark) => mark.voice === child.id && mark.mark === 'start');
  expect(mark?.timestamp).toBe(140);
});

it('establishes a nested fade origin before its first probe', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, start: 100, fade: { in: 1000 } });
  m.cue({ owner: inner, patch: ten });
  m.sync(200);
  for (let t = 201; t <= 480; t++) {
    m.sync(t);
    outer.rate = t % 2 ? 2 : 3;
  }
  expect(m.probe(a).y).toBeCloseTo(3.8);
});

it.each([130, 150])(
  'steps a frozen stagger to the last backward crossing after probing at %s',
  (at) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: counted(400), freeze: 'before', stagger: () => 100 });
    expect(x(m, at)).toBeCloseTo(at - 100);
    m.sync(150);
    owner.rate = -1;
    m.sync(250);
    owner.rate = 1;
    m.sync(350);
    owner.rate = -1;
    expect(x(m, 450)).toBeCloseTo(300);
  },
);

it('steps to the stagger on a rate the owner has since rewound over', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(400), freeze: 'before', stagger: () => 150 });
  m.sync(100);
  child.rate = 2;
  const before = x(m, 150);
  owner.rate = -1;
  expect(x(m, 225)).toBeCloseTo(before + 25);
});

it('dates a child keep-state seek at its actual visit to the owner time', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(100), freeze: 'after' });
  expect(x(m, 50)).toBe(50);
  m.sync(90);
  owner.rate = -1;
  m.sync(110);
  owner.rate = 1;
  m.sync(120);
  child.seek(110, { state: 'keep' });
  expect(x(m, 130)).toBe(120);
});

it('keeps the first stagger crossing when the clock drops later rate writes', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const child = m.cue({ patch: counted(10000), stagger: () => 100 });
  for (let i = 0; i < 257; i++) {
    m.sync(1000 + i * 10);
    child.rate = i % 2 === 0 ? 2 : 1;
  }
  expect(x(m, 3580)).toBeCloseTo(3480);
});

it('preserves the earlier freeze crossing when seeking to the exact boundary before probing', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const child = m.cue({ patch: counted(100), freeze: 'after' });
  m.probe(a);
  m.sync(150);
  child.seek(100, { state: 'keep' });
  expect(x(m, 160)).toBeCloseTo(100);
});

it('does not step a stopped child frozen at its cue after a keep-state seek', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const child = m.cue({ patch: counted(100), seek: 100, rate: 0, freeze: 'after' });
  m.probe(a);
  m.sync(50);
  child.seek(200, { state: 'keep' });
  expect(m.probe(a).x).toBeCloseTo(0);
});

it('steps a reverse child up to the owner seek that jumps across its end', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({
    owner,
    start: 0,
    patch: counted(100),
    seek: 150,
    rate: -1,
    freeze: 'after',
  });
  const before = x(m, 100);
  const voice = m.cued.find((v) => v.id === child.id);
  if (voice === undefined) throw new Error('missing child');
  m.sync(145);
  owner.seek(25, { state: 'keep' });
  expect(endReached(voice, 100, 145)).toBeCloseTo(145);
  expect(m.probe(a).x).toBeCloseTo(before + 45);
});

it('retains the time held at the exact end before continuing past it', () => {
  const run = (dense: boolean) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const child = m.cue({ patch: counted(100), freeze: 'after' });
    x(m, 50);
    m.sync(100);
    child.rate = 0;
    m.sync(150);
    if (dense) m.probe(a);
    child.rate = 1;
    return x(m, 175);
  };
  expect(run(false)).toBeCloseTo(run(true));
});

it.each([false, true])(
  'steps to the keep-state seek which jumps across its end (%s owner)',
  (seekOwner) => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const owner = m.owns({});
    const child = m.cue({ owner, patch: counted(100), freeze: 'after' });
    m.probe(a);
    m.sync(40);
    (seekOwner ? owner : child).seek(120, { state: 'keep' });
    expect(x(m, 50)).toBeCloseTo(40);
  },
);

it('finds the child end reached on two reverse clocks', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({ seek: 400, rate: -1 });
  const child = m.cue({
    owner,
    start: 0,
    rate: -1,
    seek: 350,
    patch: counted(100),
    freeze: 'after',
  });
  x(m, 125);
  const voice = m.cued.find((v) => v.id === child.id);
  if (voice === undefined) throw new Error('missing child');
  expect(endReached(voice, 100, 175)).toBeCloseTo(150);
});

it('keeps the cue clamp when its owner changes in the same frame', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  m.sync(100);
  owner.rate = 0;
  m.sync(200);
  m.cue({ owner, patch: ten, fade: { in: 200 } });
  owner.seek(150, { state: 'keep' });
  m.sync(210);
  expect(m.probe(a).y).toBeCloseTo(0.5);
});

it('starts a stateful stagger on time under two backward owners', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({ seek: 400, rate: -1 });
  const inner = m.owns({ owner: outer, start: 0, seek: 400, rate: -1 });
  m.cue({ owner: inner, start: 0, patch: counted(1000), stagger: () => 100 });
  expect(x(m, 150)).toBeCloseTo(50);
});

it('keeps an owned clock’s first, which answers before every other', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.owns({ owner });
  m.cue({ owner: child, patch: counted(10000) });
  for (let t = 1; t <= 260; t++) {
    m.sync(t);
    child.rate = t % 2 === 0 ? 1 : 2;
  }
  const voice = m.cued.find((v) => v.id === child.id);
  if (voice === undefined) throw new Error('missing owner');
  const oldest = voice.stints?.[0];
  expect(oldest?.anchorNow).toBe(0);
  expect(clockAt(voice, 0)).toBe(oldest);
  expect(clockAt(voice, -100)).toBe(oldest);
});

it('copies the established nested fade start into a projection', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, start: 100, fade: { in: 1000 } });
  m.cue({ owner: inner, patch: ten });
  m.sync(200);
  expect(m.probe(a).y).toBeCloseTo(1);
  for (let t = 201; t <= 480; t++) {
    m.sync(t);
    outer.rate = t % 2 ? 2 : 3;
  }
  expect(m.project(490).probe(a).y).toBeCloseTo(3.9);
});

it('starts the fixed step grid at a cue on a paused owner', () => {
  const m = mix<Part, Pose>(K, { stepMs: 10 });
  m.sync(0);
  const owner = m.owns({});
  m.sync(100);
  owner.rate = 0;
  m.sync(200);
  m.cue({ owner, patch: counted(400) });
  expect(m.probe(a).x).toBeCloseTo(0);
});

it('keeps the date a start played at a plateau’s edge under a reversed ancestor', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer, remap: plateau });
  const child = m.cue({ owner: inner, patch: ramp, start: 100, freeze: 'both' });
  m.sync(400);
  outer.rate = -1;
  const mark = m.marks(0, 800).find((mark) => mark.voice === child.id && mark.mark === 'start');
  expect(mark?.timestamp).toBeCloseTo(100);
});

it('keeps the date of a start its owner was sought past as a ramp takes it back through', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({ seek: 200 });
  const child = m.cue({ owner, patch: ramp, start: 150, freeze: 'both' });
  owner.ramp(-1, 200);
  const mark = m.marks(-100, 300).find((mark) => mark.voice === child.id && mark.mark === 'start');
  expect(mark?.timestamp).toBeCloseTo(-50);
});

it('ignores the displaced child clock when recrossing a frozen edge on a branch', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(120), freeze: 'after' });
  x(m, 150);
  child.rate = -1;
  owner.rate = -1;
  const before = x(m, 200);
  child.rate = 2;
  owner.rate = 1;
  expect(x(m, 230)).toBeCloseTo(before + 10);
});

it('redates a waiting leaf fade when an inner owner takes its faster clock again', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const outer = m.owns({});
  const inner = m.owns({ owner: outer });
  m.cue({ owner: inner, patch: ten, stagger: () => 300, fade: { in: 100 } });
  m.probe(a);
  m.sync(100);
  inner.rate = 2;
  m.sync(120);
  outer.rate = -1;
  m.sync(150);
  outer.rate = 1;
  m.sync(270);
  expect(m.probe(a).y).toBeCloseTo(1);
  expect(m.probe(b).y).toBeCloseTo(1);
});

it('settles a fitted child when its reversing span seeks exactly to the child end', async () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 200 });
  const child = m.cue({ patch: ramp, owner, loop: false });
  m.sync(40);
  owner.rate = -1;
  owner.seek(100);
  m.sync(40);
  expect(child.state).toBe('done');
  await expect(child.played).resolves.toBe(true);
});

it('keeps a reversing span’s controls when landing a child prunes its log', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 20, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.span({ duration: 160, spill: 'overrun' });
  const child = m.cue({
    patch: patch<Part, Pose>(250, () => ({ y: 1 }), { writes: ['y'] }),
    owner,
  });
  m.sync(20);
  child.fade({ at: 90, over: 0 });
  owner.rate = -1;
  owner.seek(700);
  const span = m.cued.find((voice) => voice.id === owner.id);
  if (span === undefined) throw new Error('missing span');
  m.sync(400);
  expect(span.log?.at(-1)?.seq).toBe(m.seq);
  expect(span.log?.at(-1)?.rate).toBe(-1);
});

it('restores an owned ramp’s incoming half immediately after an owner seek', () => {
  const m = mix<Part, Pose>(K);
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: clock });
  child.ramp(-1, 200);
  m.sync(125);
  expect(child.elapsed).toBeCloseTo(46.875);
  owner.seek(50);
  expect(child.elapsed).toBeCloseTo(37.5);
  expect(child.rate).toBeCloseTo(0.5);
  expect(m.probe(a).x).toBeCloseTo(37.5);
});

it('rebuilds a kept owner weight on its default handle seek', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const memory = {};
  const owner = m.owns({
    weight: (_subject, s) => ++s.keep(memory, () => ({ count: 0 })).count / 10,
  });
  m.cue({ patch: ten, owner, loop: true });
  m.sync(0);
  expect(m.probe(a).y).toBe(1);
  m.sync(10);
  expect(m.probe(a).y).toBe(2);
  expect(owner.seek(0)).toBe('stepped');
  m.sync(20);
  expect(m.probe(a).y).toBe(1);
});

it('refuses two start sources on a cue or an owner but accepts an out-only anchor', () => {
  const m = mix<Part, Pose>(K);
  expect(() => m.cue({ patch: clock, start: 300, anchor: { start: 600 } })).toThrow(
    /start or an anchored start/,
  );
  expect(() => m.owns({ start: 300, anchor: { in: 600 } })).toThrow(/start or an anchored start/);
  expect(() => m.owns({ start: 300, anchor: { out: 600 } })).not.toThrow();
});

describe('a voice settles the first exit crossed between frames', () => {
  const part = (duration: number) =>
    patch<Part, Pose>(duration, () => ({ y: 1 }), { writes: ['y'] });
  for (const history of [false, true]) {
    for (const kind of [
      'freeze',
      'freeze before authored fade',
      'authored',
      'fade end',
      'authored fade through its pass end',
      'owner reverse',
      'owner pause',
      'owner reverse with sibling',
      'owner pause with sibling',
    ] as const) {
      it(`${kind} gives the same settlement across a long frame, history ${history}`, async () => {
        const run = async (fine: boolean) => {
          const m = mix<Part, Pose>(
            K,
            history ? { history: { ms: 1000, tape } } : undefined,
          ) as Mixer<Part, Pose>;
          m.sync(0);
          const owner = kind.startsWith('owner') ? m.owns({}) : undefined;
          if (kind.endsWith('with sibling'))
            m.cue({ patch: part(1000), owner, loop: true, freeze: 'before' });
          const h = m.cue({
            patch: part(kind === 'authored' ? 1000 : kind.startsWith('owner pause') ? 15 : 100),
            freeze: kind.startsWith('freeze') ? 'after' : undefined,
            owner,
          });
          const voice = m.cued.find((voice) => voice.id === h.id);
          let played: boolean | undefined;
          void h.played.then((value) => {
            played = value;
          });
          const frame = (at: number, between: number, to: number, change: () => void) => {
            m.sync(at);
            change();
            if (fine) m.sync(between);
            m.sync(to);
          };
          if (kind === 'freeze') frame(50, 150, 290, () => h.ramp(-1, 240));
          else if (kind === 'freeze before authored fade') {
            frame(50, 150, 450, () => {
              h.ramp(-1, 240);
              h.fade({ at: 400, over: 0 });
            });
          } else if (kind === 'authored') {
            frame(100, 200, 450, () => {
              h.ramp(-1, 100);
              h.fade({ at: 400, over: 0 });
            });
          } else if (kind === 'fade end') frame(50, 75, 120, () => h.fade({ over: 20 }));
          else if (kind === 'authored fade through its pass end')
            frame(50, 90, 150, () => h.fade({ at: 60, over: 60 }));
          else if (kind.startsWith('owner reverse')) {
            frame(90, 115, 210, () => {
              h.ramp(-1, 80);
              owner?.ramp(-1, 120);
            });
          } else {
            frame(0, 25, 200, () => {
              h.ramp(-1, 100);
              owner?.ramp(0, 180);
            });
          }
          await Promise.resolve();
          return { played, out: voice?.out?.at, done: voice?.doneAt };
        };
        const expected = await run(true);
        expect(expected.played).toBe(kind !== 'fade end');
        expect(await run(false)).toEqual(expected);
      });
    }
  }
});

it.each([false, true])('refreshes an owner input on an early child read (gap %s)', (useGap) => {
  const m = mix<Part, Pose>(K, { lanes: false });
  m.sync(0);
  const amount = level<Part>(0.25);
  const signal = input<Part>(
    (subject, setting) => (amount(subject, setting) * setting.dt) / 16,
    [amount],
  );
  const owner = m.owns({ weight: useGap ? signal : amount });
  const p = patch<Part, Pose>(1000, (_p, _subject, setting) => ({ x: setting.weight }), {
    writes: ['x'],
    velocity: () => ({ x: 0 }),
  });
  m.cue({ owner, patch: p });
  m.probe(a);
  m.sync(16);
  m.probe(a);
  const child = m.cue({ owner, patch: p });
  amount.set(0.75);
  const early = child.read(a, 0)?.value;
  m.probe(a);
  expect(early).toBeCloseTo(0.75, 12);
  expect(child.weightOf(a)).toBeCloseTo(0.75, 12);
});

it('restores a reversing owner live while a quiet child is returning to its passes', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const owner = m.owns({ freeze: 'before' });
  m.cue({ patch: ramp, owner, start: -300 });
  m.cue({ patch: ramp, owner, start: 500 });
  m.sync(100);
  owner.rate = -1;
  m.sync(210);
  expect(owner.state).toBe('live');
  m.sync(220);
  m.seek(210);
  expect(owner.state).toBe('live');
  m.close();
});

it('keeps an endless child for a scheduled return through its start', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 2000, tape } });
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: clock, loop: true, start: 100 });
  m.sync(200);
  owner.rate = -1;
  owner.ramp(1, 600);
  m.sync(500);
  expect(child.state).toBe('live');
  expect(m.probe(a).x).toBe(0);
  m.sync(800);
  expect(m.probe(a).x).toBeCloseTo(100);
});

it.each([{ seek: 100 }, { rate: -1 }, {}])(
  'leaves a child waiting while its own owner waits at its very start, %o',
  (spec) => {
    const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
    m.sync(0);
    const outer = m.owns({ rate: -1, seek: 100 });
    // Its start is what `outer` reads now, and `outer` runs back from there.
    const inner = m.owns({ owner: outer, freeze: 'before', ...spec });
    const child = m.cue({ owner: inner, start: 0, rate: 1, patch: ten });
    expect(inner.state).toBe('pending');
    expect(child.state).toBe('pending');
    m.sync(10);
    expect(child.state).toBe('pending');
    m.seek(0);
    expect(child.state).toBe('pending');
    m.sync(20);
    expect(child.state).toBe('pending');
    outer.rate = 1;
    m.sync(80);
    expect(inner.state).toBe('live');
    m.close();
  },
);

it('dates a child from the seek that opened it, under an owner that stands still', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1e4, tape } });
  m.sync(0);
  const outer = m.span({ start: 60, duration: 2000 });
  const inner = m.span({ owner: outer, duration: 2000 });
  const child = m.cue({
    owner: inner,
    patch: patch<Part, Pose>(60, () => ({ y: 10 }), { writes: ['y'] }),
    loop: false,
    freeze: 'after',
    fade: { in: 100 },
  });
  m.sync(40);
  inner.rate = -1;
  m.sync(100);
  outer.rate = 0;
  m.sync(240);
  expect(child.state).toBe('pending');
  inner.seek(700);
  m.sync(260);
  m.sync(280);
  // 40 of its 100 ms fade in, from the seek at 240.
  expect(m.probe(a).y).toBeCloseTo(4);
  expect(m.project(280).probe(a).y).toBeCloseTo(4);
  m.close();
});

it('places a sought child’s fade on the restored paused clock', () => {
  const m = mix<Part, Pose>(K);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: clock, loop: true, name: 'child', anchor: { out: 500 } });
  m.sync(0);
  m.sync(50);
  owner.rate = 0;
  owner.seek(100);
  m.sync(50);
  const out = () => m.marks(0, 1000).find((mark) => mark.voice === child.id && mark.mark === 'out');
  expect(out()).toBeUndefined();
  owner.rate = 1;
  m.sync(50);
  expect(out()?.timestamp).toBeCloseTo(450);
});

it('predicts a child’s opening-leg exit beyond a reversing owner’s dip', () => {
  const m = mix<Part, Pose>(K);
  const owner = m.owns({});
  const child = m.cue({
    owner,
    name: 'child',
    patch: patch<Part, Pose>(130, () => ({ x: 1 }), { writes: ['x'] }),
  });
  m.sync(0);
  m.sync(100);
  owner.rate = -1;
  owner.ramp(1, 40);
  child.ramp(-1, 400);
  const predicted = m
    .marks(100, 250)
    .find((mark) => mark.voice === child.id && mark.mark === 'out');
  expect(predicted?.timestamp).toBeCloseTo(140 + 200 - Math.sqrt(28_000));
  m.sync(180);
  expect(child.state).toBe('done');
});

it.each(['fade', 'backward'] as const)(
  'refits spans in crossing order through a %s exit',
  (kind) => {
    const run = (split: boolean) => {
      const m = mix<Part, Pose>(K);
      const order: string[] = [];
      let tell = () => {};
      const span = m.span({
        order: 'together',
        fit: (_span, _kids, plan) => {
          tell();
          return plan;
        },
      });
      const first = m.cue({ owner: span, patch: counted(kind === 'fade' ? 40 : 300) });
      const second = m.cue({ owner: span, patch: counted(300) });
      m.cue({ owner: span, patch: counted(500) });
      m.sync(0);
      m.sync(20);
      if (kind === 'fade') second.fade({ over: 60 });
      else {
        first.rate = -0.25;
        second.rate = -1;
      }
      tell = () => order.push(`${first.state}/${second.state}`);
      if (split) m.sync(60);
      m.sync(120);
      expect(order.length).toBeGreaterThan(1);
      return order;
    };
    expect(run(false)).toEqual(run(true));
  },
);

it('forecasts a quiet child returning to a previous clock inside its pass', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: counted(100) });
  m.cue({ owner, patch: counted(1000) });
  m.sync(50);
  child.seek(200);
  m.sync(80);
  owner.rate = -1;
  const voice = m.cued.find((v) => v.id === child.id);
  if (voice === undefined) throw new Error('missing child');
  expect(passReturn(voice, 80)).toBeCloseTo(110);
});
