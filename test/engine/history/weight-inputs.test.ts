import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  type Handle,
  input,
  kit,
  level,
  type Mix,
  type MixOptions,
  mix,
  patch,
  peak,
  type Signal,
  scale,
  slew,
  sum,
} from '../../../src/index.js';
import { memoryStore } from '../../store.js';

/** A weight built on an input and on an `around` ball: read back, the input is as recorded, the ball as it stands. */

type Dot = { id: string };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const dot: Dot = { id: 'dot' };
const far: Dot = { id: 'far' };
const tape = createHistory;
const flat = () => patch<Dot, Pose>(1e6, () => ({ x: 1 }), { writes: ['x'] });

/** `near` holds `dot` at 0.5 where the ball is at 0, and 1 where it is at 1; `far` is always outside. */
function scene(opts: MixOptions<unknown, Dot> = {}) {
  const m = mix<Dot, Pose>(K, { history: { ms: 1e5, tape, inputs: true }, ...opts });
  m.plot([dot, far], Float64Array.of(1, 0, 100, 0));
  const ball = { x: 0, y: 0, r: 2 };
  const knob = level<Dot>(0.2);
  const near = m.around(ball);
  return { m, ball, knob, near };
}

const times = (a: Signal<Dot>, b: Signal<Dot>) =>
  input<Dot>((s, st) => a(s, st) * b(s, st), [a, b]);

const x = (m: { probe(s: Dot): Pose }, s = dot) => m.probe(s).x;

/** Plays the knob at 0.2 to 100 ms and 0.8 after, then moves the ball onto `dot`. */
function play({ m, ball, knob }: ReturnType<typeof scene>, until = 200) {
  for (let t = 0; t <= until; t += 20) {
    if (t === 100) knob.set(0.8);
    m.sync(t);
    m.probe(dot);
    m.probe(far);
  }
  ball.x = 1;
}

describe.each([true, false])('a weight of level * around read back, lanes %s', (lanes) => {
  it('projects the recorded level with the ball where it is now', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    play(s);
    expect(x(s.m.project(40))).toBeCloseTo(0.2);
    expect(x(s.m.project(140))).toBeCloseTo(0.8);
    s.ball.x = 0;
    expect(x(s.m.project(40))).toBeCloseTo(0.1);
  });

  it('assesses it as held, since its ball can still move', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    play(s);
    expect(s.m.project(40).assess(dot).x).toBe('held');
  });

  it('keeps recording past a seek back', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    play(s);
    s.m.seek(120);
    expect(x(s.m.project(40))).toBeCloseTo(0.2);
    s.knob.set(0.4);
    s.m.sync(300);
    x(s.m);
    expect(x(s.m.project(40))).toBeCloseTo(0.2);
    expect(x(s.m.project(120))).toBeCloseTo(0.8);
  });

  it('reads a bounded one as the same weight unbounded', () => {
    const read = (bounded: boolean) => {
      const s = scene({ lanes });
      s.m.cue({
        patch: flat(),
        weight: times(s.knob, s.near),
        ...(bounded ? { within: s.ball } : {}),
      });
      play(s);
      const out = [x(s.m.project(40)), x(s.m.project(140))];
      // Outside until now: what the level was then is known all the same.
      s.ball.x = 100;
      return [...out, x(s.m.project(40), far), x(s.m.project(140), far), x(s.m.project(40))];
    };
    const plain = read(false);
    for (const [i, want] of [0.2, 0.8, 0.2, 0.8, 0].entries()) expect(plain[i]).toBeCloseTo(want);
    expect(read(true)).toEqual(plain);
  });

  it("reads an owner's", () => {
    const s = scene({ lanes });
    const owner = s.m.owns({ weight: times(s.knob, s.near) });
    s.m.cue({ patch: flat(), owner });
    play(s);
    expect(x(s.m.project(40))).toBeCloseTo(0.2);
    expect(x(s.m.project(140))).toBeCloseTo(0.8);
    expect(s.m.project(40).assess(dot).x).toBe('held');
  });

  it("reads a blend's selector", () => {
    const s = scene({ lanes });
    const holds = (v: number) => patch<Dot, Pose>(1e6, () => ({ x: v }), { writes: ['x'] });
    s.m.blend([holds(0), holds(10)], times(s.knob, s.near));
    play(s);
    expect(x(s.m.project(40))).toBeCloseTo(2);
    expect(x(s.m.project(140))).toBeCloseTo(8);
  });

  it('reads back from a paged store', async () => {
    const m = scene({
      lanes,
      keyOf: (s) => s.id,
      history: { ms: 60, tape, inputs: true, store: memoryStore() },
    });
    m.m.cue({ patch: flat(), weight: times(m.knob, m.near) });
    play(m, 600);
    await m.m.prepare(0);
    expect(x(m.m.project(40))).toBeCloseTo(0.2);
    expect(x(m.m.project(140))).toBeCloseTo(0.8);
  });

  it('reads an input the weight left unread, as a weight that stops at 0 does', () => {
    const s = scene({ lanes });
    const { near, knob } = s;
    s.m.cue({
      patch: flat(),
      weight: input<Dot>(
        (d, st) => (near(d, st) === 0 ? 0 : near(d, st) * knob(d, st)),
        [near, knob],
      ),
    });
    play(s);
    s.ball.x = 100;
    expect(x(s.m.project(40), far)).toBeCloseTo(0.2);
    expect(x(s.m.project(140), far)).toBeCloseTo(0.8);
  });

  it("reads a host's own input, one for each subject", () => {
    const s = scene({ lanes });
    let pressed = 0.3;
    const press = input<Dot>((d) => (d === dot ? pressed : 0));
    s.m.cue({ patch: flat(), weight: times(press, s.near) });
    s.m.sync(0);
    x(s.m);
    pressed = 0.6;
    s.m.sync(100);
    x(s.m);
    s.m.sync(120);
    pressed = 0.9;
    s.ball.x = 1;
    expect(x(s.m.project(0))).toBeCloseTo(0.3);
    expect(x(s.m.project(100))).toBeCloseTo(0.6);
  });

  it('reads a follower over the level as it was recorded', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(slew(s.knob, { riseMs: 200 }), s.near) });
    play(s);
    // From 0.2 at 80 ms, 1 per 200 ms: 0.5 at 140.
    expect(x(s.m.project(140))).toBeCloseTo(0.5);
  });

  it('gives each frame of a paused clock its own level', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    s.m.sync(0);
    s.m.rate = 0;
    const frames: number[] = [];
    for (const [i, v] of [0.3, 0.6].entries()) {
      s.knob.set(v);
      s.m.sync(100 * (i + 1));
      x(s.m);
      frames.push(s.m.seq);
    }
    s.ball.x = 1;
    expect(x(s.m.project({ frame: frames[0] as number }))).toBeCloseTo(0.3);
    expect(x(s.m.project({ frame: frames[1] as number }))).toBeCloseTo(0.6);
  });

  it('keeps what one subject read as another is read again in the same frame', () => {
    const s = scene({ lanes });
    const other: Dot = { id: 'other' };
    s.m.plot([dot, other], Float64Array.of(1, 0, 1, 0));
    s.ball.x = 1;
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    s.m.sync(0);
    s.m.probe(dot);
    s.m.probe(other);
    s.knob.set(0.8);
    s.m.probe(dot);
    s.m.sync(20);
    s.m.probe(dot);
    s.m.probe(other);
    const then = s.m.project(0);
    expect(x(then)).toBeCloseTo(0.8);
    expect(x(then, other)).toBeCloseTo(0.2);
  });

  it('reads the level a dropped subject had', () => {
    const s = scene({ lanes });
    s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
    play(s);
    s.m.drop(dot);
    s.m.sync(220);
    expect(x(s.m.project(40))).toBeCloseTo(0.2);
  });
});

it('plays the same recorded or not, its followers read or left unread', () => {
  const run = (inputs: boolean, bounded = false) => {
    const s = scene({ history: { ms: 1e5, tape, inputs } });
    const follow = slew(
      peak(s.knob, () => 0.1),
      { riseMs: 300, fallMs: 300 },
    );
    const eased = slew(s.knob, { riseMs: 300 });
    const h: Handle<Dot> = s.m.cue({
      patch: flat(),
      weight: input<Dot>(
        (d, st) => (s.near(d, st) > 0 ? follow(d, st) * eased(d, st) : 0),
        [s.near, follow, eased],
      ),
      ...(bounded ? { within: s.ball } : {}),
    });
    const out: number[] = [];
    for (let t = 0; t <= 400; t += 20) {
      if (t === 100) s.knob.set(0.9);
      s.ball.x = t > 160 && t < 260 ? 100 : 0;
      s.m.sync(t);
      out.push(x(s.m), x(s.m, far), h.weightOf(dot));
    }
    return out;
  };
  expect(run(true)).toEqual(run(false));
  expect(run(true, true)).toEqual(run(false));
});

it("keeps another mix's reads out of a weight that probes it", () => {
  const s = scene();
  const other: Mix<Dot, Pose> = mix<Dot, Pose>(K);
  other.cue({ patch: flat(), weight: s.knob });
  other.sync(0);
  s.m.cue({
    patch: flat(),
    weight: input<Dot>(
      (d, st) => other.probe(d).x * s.near(d, st) + 0 * s.knob(d, st),
      [s.near, s.knob],
    ),
  });
  s.m.sync(0);
  x(s.m);
  s.knob.set(0.7);
  s.ball.x = 1;
  // The other mix is live, so it reads its level as it stands.
  expect(x(s.m.project(0))).toBeCloseTo(0.7);
});

it('records a weight whole where an input under it is flagged by hand', () => {
  const s = scene();
  let v = 0.2;
  const flagged = Object.assign(() => v, { input: true as const });
  s.m.cue({ patch: flat(), weight: times(flagged, s.near) });
  s.m.sync(0);
  x(s.m);
  s.m.sync(20);
  v = 0.8;
  s.ball.x = 1;
  expect(x(s.m.project(0))).toBeCloseTo(0.1);
});

it('says a read back is held where the input the weight stopped short of throws', () => {
  const s = scene();
  const picky = input<Dot>((d) => {
    if (d === far) throw new Error('too far');
    return 0.5;
  });
  const { near } = s;
  s.m.cue({
    patch: flat(),
    weight: input<Dot>(
      (d, st) => (d === dot ? near(d, st) * picky(d, st) : near(d, st)),
      [near, picky],
    ),
  });
  s.m.sync(0);
  expect(x(s.m, far)).toBe(0);
  expect(x(s.m)).toBeCloseTo(0.25);
  s.m.sync(20);
  s.ball.x = 100;
  const past = s.m.project(0);
  expect(x(past, far)).toBe(1);
  expect(past.assess(far).x).toBe('held');
});

it('sees through an input made of a weight that is one already', () => {
  const s = scene();
  s.m.cue({ patch: flat(), weight: input<Dot>(times(s.knob, s.near)) });
  play(s);
  expect(x(s.m.project(40))).toBeCloseTo(0.2);
  expect(x(s.m.project(140))).toBeCloseTo(0.8);
});

it('dates an input by the last read of its frame', () => {
  const s = scene();
  s.m.cue({ patch: flat(), weight: times(s.knob, s.near) });
  s.m.sync(0);
  x(s.m);
  s.m.sync(20);
  s.knob.set(0.8);
  x(s.m);
  expect(x(s.m.project(0))).toBeCloseTo(0.1);
  expect(x(s.m.project(20))).toBeCloseTo(0.4);
});

it("leaves a host's own input unread where the weight does, since asking it may move the mix", () => {
  const run = (inputs: boolean) => {
    const s = scene({ maxDt: 20, history: { ms: 1e5, tape, inputs } });
    s.m.cue({
      patch: patch<Dot, Pose, { n: number }>(1e6, (_p, _d, st) => ({ x: st.state.n }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (st, dt) => {
          st.n += dt;
        },
      }),
      subjects: [far],
    });
    let asked = 0;
    const lean = input<Dot>(() => {
      asked++;
      return s.m.probe(far).x;
    });
    s.m.cue({
      patch: flat(),
      subjects: [dot],
      weight: input<Dot>((d, st) => (s.near(d, st) === 0 ? 0 : lean(d, st)), [s.near, lean]),
    });
    s.ball.x = 50;
    for (let t = 0; t <= 100; t += 20) {
      s.m.sync(t);
      x(s.m);
    }
    return [asked, x(s.m, far)];
  };
  expect(run(true)).toEqual(run(false));
});

it('records a weight whole where reading it sets a level under it', () => {
  const s = scene();
  const weight = input<Dot>(
    (d, st) => {
      const w = s.knob(d, st) * s.near(d, st);
      s.knob.set(0.8);
      return w;
    },
    [s.knob, s.near],
  );
  s.m.cue({ patch: flat(), weight });
  s.m.sync(0);
  expect(x(s.m)).toBeCloseTo(0.1);
  s.m.sync(20);
  s.m.probe(dot);
  s.ball.x = 1;
  expect(x(s.m.project(0))).toBeCloseTo(0.1);
});

it('records a weight whole where it reads an input for another subject', () => {
  const s = scene();
  let pressed = 0.6;
  const press = input<Dot>((d) => (d === far ? pressed : 0.9));
  s.m.cue({
    patch: flat(),
    weight: input<Dot>((d, st) => press(far, st) * s.near(d, st), [press, s.near]),
  });
  s.ball.x = 1;
  s.m.sync(0);
  expect(x(s.m)).toBeCloseTo(0.6);
  s.m.sync(20);
  pressed = 0.1;
  expect(x(s.m.project(0))).toBeCloseTo(0.6);
});

it('records what a blend showed, not what its inputs read since', () => {
  const s = scene();
  s.ball.x = 1;
  let v = 0.2;
  let asked = 0;
  const host = input<Dot>(() => {
    asked++;
    return v;
  });
  const holds = (n: number) => patch<Dot, Pose>(1e6, () => ({ x: n }), { writes: ['x'] });
  s.m.blend([holds(0), holds(10)], times(host, s.near));
  s.m.sync(0);
  expect(x(s.m)).toBeCloseTo(2);
  v = 0.9;
  expect(x(s.m)).toBeCloseTo(2);
  expect(asked).toBe(1);
  s.m.sync(20);
  expect(x(s.m.project(0))).toBeCloseTo(2);
});

it("steps a blend's unread follower as a plain voice's", () => {
  const read = (blend: boolean) => {
    const s = scene();
    s.knob.set(0);
    const eased = slew(s.knob, { riseMs: 100 });
    const by = input<Dot>((d, st) => (s.near(d, st) === 0 ? 0 : eased(d, st)), [s.near, eased]);
    const one = flat();
    if (blend) s.m.blend([patch<Dot, Pose>(1e6, () => ({ x: 0 }), { writes: ['x'] }), one], by);
    else s.m.cue({ patch: one, weight: by });
    s.m.sync(0);
    x(s.m);
    s.knob.set(1);
    s.ball.x = 100;
    s.m.sync(20);
    x(s.m);
    s.m.sync(40);
    x(s.m);
    s.ball.x = 0;
    return x(s.m.project(20));
  };
  expect(read(false)).toBeCloseTo(0.2);
  expect(read(true)).toBeCloseTo(0.2);
});

it.each(['voice', 'owner'])('reads back a follower over the ball on a %s as it was shown', (on) => {
  const s = scene();
  const weight = slew(times(s.knob, s.near), { riseMs: 200, fallMs: 200 });
  if (on === 'voice') s.m.cue({ patch: flat(), weight });
  else s.m.cue({ patch: flat(), owner: s.m.owns({ weight }) });
  const seen: number[] = [];
  for (let t = 0; t <= 200; t += 20) {
    if (t === 100) s.knob.set(0.8);
    s.m.sync(t);
    seen.push(x(s.m));
  }
  const past = s.m.project(140);
  expect(x(past)).toBeCloseTo(seen[7] as number);
  expect(past.assess(dot).x).toBe('exact');
});

it("says an owner's weight that keeps state of its own over a ball is held", () => {
  const s = scene();
  const key = {};
  const weight = input<Dot>(
    (d, st) => {
      const k = st.keep(key, () => ({ n: 0 }));
      k.n += st.dt / 1000;
      return Math.min(1, k.n) * s.knob(d, st) * s.near(d, st);
    },
    [s.knob, s.near],
  );
  s.m.cue({ patch: flat(), owner: s.m.owns({ weight }) });
  play(s);
  expect(s.m.project(150).assess(dot).x).toBe('held');
});

it('records a combinator marked an input whole, though nothing under it is one', () => {
  const s = scene();
  let v = 0.2;
  s.ball.x = 100;
  s.m.cue({ patch: flat(), weight: input<Dot>(peak(s.near, () => v)) });
  s.m.sync(0);
  x(s.m);
  s.m.sync(20);
  v = 0.8;
  expect(x(s.m.project(0))).toBeCloseTo(0.2);
});

it.each([true, false])('projects a transparent input over a moved ball, lanes %s', (lanes) => {
  const s = scene({ lanes });
  s.m.cue({ patch: flat(), weight: times(s.knob, input(s.near)) });
  play(s);
  expect(x(s.m.project(40))).toBeCloseTo(0.2);
});

it.each([true, false])('records a ball follower beside a level whole, lanes %s', (lanes) => {
  const s = scene({ lanes });
  const weight = times(s.knob, slew(s.near, { riseMs: 200, fallMs: 200 }));
  s.m.cue({ patch: flat(), owner: s.m.owns({ weight }) });
  play(s);
  expect(x(s.m.project(40))).toBeCloseTo(0.1);
});

it('records a weight whole when one input gives different values in the same read', () => {
  const s = scene();
  let value = 0;
  const next = input<Dot>(() => ++value / 10);
  const weight = input<Dot>((d, st) => s.near(d, st) * (next(d, st) + next(d, st)), [s.near, next]);
  s.m.cue({ patch: flat(), weight });
  s.m.sync(0);
  const was = x(s.m);
  s.m.sync(20);
  s.ball.x = 1;
  expect(x(s.m.project(0))).toBeCloseTo(was);
});

it('does not run custom easing for a weight that stopped at its ball edge', () => {
  const s = scene({ lanes: false });
  const curve = scale(s.knob, 0, 1, {
    curve: () => {
      throw new Error('unread calibration');
    },
  });
  s.ball.x = 100;
  const weight = input<Dot>((d, st) => s.near(d, st) && curve(d, st), [s.near, curve]);
  s.m.cue({ patch: flat(), weight });
  s.m.sync(0);
  expect(x(s.m)).toBe(0);
});

it('uses the recorded level when a moved ball makes custom easing necessary', () => {
  const s = scene({ lanes: false });
  const curve = scale(s.knob, 0, 1, { curve: (u) => u * u });
  s.ball.x = 100;
  const weight = input<Dot>((d, st) => s.near(d, st) && curve(d, st), [s.near, curve]);
  s.m.cue({ patch: flat(), weight });
  s.m.sync(0);
  expect(x(s.m)).toBe(0);
  s.m.sync(20);
  s.knob.set(0.8);
  s.ball.x = 1;
  expect(x(s.m.project(0))).toBeCloseTo(0.04);
});

it('keeps a nested subject probe outside a spatial weight’s history taps', () => {
  const s = scene({ lanes: false });
  const press = input<Dot>((d) => (d === far ? 0.8 : 0.2));
  let nested = true;
  s.m.cue({ patch: flat(), subjects: [far], weight: press });
  s.m.cue({
    patch: flat(),
    subjects: [dot],
    weight: input<Dot>(
      (d, st) => {
        if (nested) s.m.probe(far);
        return s.near(d, st) * press(d, st);
      },
      [s.near, press],
    ),
  });
  play(s);
  nested = false;
  expect(x(s.m.project(40))).toBeCloseTo(0.2);
});
