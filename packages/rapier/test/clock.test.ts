import R2 from '@dimforge/rapier2d-compat';
import { kit, patch, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { at } from './scenes.js';

/** A 1 kg ball with gravity off, pushed by a force that swings on the mix clock. */
function swung(opts: { maxDt?: number; reduce?: boolean } = {}) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: { ms: 10_000, every: 250, tape },
    ...opts,
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  ball.drive({
    patch: patch<object, Pose2>(
      2000,
      (phase) => ({ force: [Math.sin(phase * Math.PI * 2) * 4, 1] }),
      {
        writes: ['force'],
      },
    ),
  });
  return { sim, x: () => [...(sim.mix.probe(ball) as Pose2).position] };
}

it('replays a seek back across a rate ramp and a rate change exactly', () => {
  const s = swung();
  const want = [];
  for (let f = 0; f <= 300; f++) {
    if (f === 60) s.sim.mix.ramp(0.25, 1000);
    if (f === 200) s.sim.mix.rate = 2;
    s.sim.sync(at(f));
    want.push(s.x());
  }
  s.sim.mix.seek(at(50));
  const shift = at(300) - at(50);
  const got = [];
  for (let f = 51; f <= 300; f++) {
    s.sim.sync(at(f) + shift);
    got.push(s.x());
  }
  expect(got).toEqual(want.slice(51));
  expect(want[300]).not.toEqual(want[60]);
});

it('holds the world still at rate 0, and leaves out the time a rebase drops', () => {
  const s = swung();
  for (let f = 0; f <= 30; f++) s.sim.sync(at(f));
  const before = s.x();
  s.sim.mix.rate = 0;
  for (let f = 31; f <= 60; f++) s.sim.sync(at(f));
  expect(s.x()).toEqual(before);

  const a = swung();
  const b = swung();
  for (let f = 0; f <= 30; f++) {
    a.sim.sync(at(f));
    b.sim.sync(at(f));
  }
  // A tab hidden for five seconds comes back. The frame it comes back on counts no time, so the
  // world stands a frame behind one that never left, and is otherwise the same.
  b.sim.mix.rebase();
  for (let f = 31; f <= 61; f++) {
    if (f <= 60) a.sim.sync(at(f));
    b.sim.sync(at(f) + 5000);
  }
  expect(b.sim.mix.now).toBe(a.sim.mix.now);
  expect(b.x()).toEqual(a.x());
});

it('catches a long frame up step by step, or as far as the mix’s maxDt lets it', () => {
  const step = vi.spyOn(R2.World.prototype, 'step');
  const run = (opts: { maxDt?: number }) => {
    const s = swung(opts);
    s.sim.sync(at(0));
    s.sim.sync(at(1));
    step.mockClear();
    s.sim.sync(at(1) + 2000);
    const long = step.mock.calls.length;
    step.mockClear();
    s.sim.sync(at(2) + 2000);
    return [long, step.mock.calls.length];
  };
  // Two seconds at 60 steps a second; under maxDt 100 six, and the rest are dropped, not owed.
  expect(run({})).toEqual([120, 1]);
  expect(run({ maxDt: 100 })).toEqual([6, 1]);
  step.mockRestore();
});

it('replays a frame maxDt capped the same way on a seek', () => {
  const s = swung({ maxDt: 100 });
  const want = [];
  const late = (f: number) => (f >= 100 ? 2000 : 0);
  for (let f = 0; f <= 200; f++) {
    s.sim.sync(at(f) + late(f));
    want.push(s.x());
  }
  s.sim.mix.seek(at(50));
  const shift = at(200) + late(200) - at(50);
  const got = [];
  for (let f = 51; f <= 200; f++) {
    s.sim.sync(at(f) + late(f) + shift);
    got.push(s.x());
  }
  expect(got).toEqual(want.slice(51));
});

/** A 1 kg ball with gravity off, on 16 ms steps, synced at the mix times given. */
function stepped(stepMs = 16) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs,
    history: { ms: 10_000, every: 250, tape },
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  const vx = () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x;
  return { sim, ball, vx, sync: (t: number) => sim.sync(1000 + t) };
}

it('applies an impulse on the first step ending after the call', () => {
  const { ball, vx, sync } = stepped();
  sync(0);
  sync(15.99);
  ball.impulse([1, 0]);
  sync(16);
  expect(vx()).toBeCloseTo(1, 6);
});

it('pushes each step by the frame that takes it, not one before it', () => {
  const { ball, vx, sync } = stepped();
  sync(0);
  const h = ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [10, 0] }), { writes: ['force'] }),
  });
  sync(15.99);
  h.weight = 0;
  sync(16);
  expect(vx()).toBe(0);
});

it("applies an impulse made before the world's first step once", () => {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  t.sync(1000);
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 16,
    name: 'first',
    transport: t,
  });
  sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1)).impulse([1, 0]);
  for (const ms of [4, 20, 36]) {
    t.sync(1000 + ms);
    sim.step();
  }
  expect((sim.world() as unknown as R2.World).getRigidBody(0).linvel().x).toBeCloseTo(1, 6);
});

it('steps the world under reduced motion as it does at full motion', () => {
  const run = (reduce: boolean) => {
    const s = swung({ reduce });
    const out = [];
    for (let f = 0; f <= 120; f++) {
      s.sim.sync(at(f));
      out.push(s.x());
    }
    return out;
  };
  const full = run(false);
  expect(full[120]?.[1]).toBeGreaterThan(0.5);
  expect(run(true)).toEqual(full);
});

it('replays a step through a frame paused at its end with the push it took', () => {
  const { sim, ball, sync } = stepped();
  const h = ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [10, 0] }), { writes: ['force'] }),
  });
  const pose = () => {
    const b = (sim.world() as unknown as R2.World).getRigidBody(0);
    return { x: b.translation().x, vx: b.linvel().x };
  };
  for (let ms = 0; ms <= 320; ms += 16) sync(ms);
  const want = pose();
  sim.mix.rate = 0;
  h.weight = 0;
  sync(336);
  sim.mix.rate = 1;
  for (let ms = 352; ms <= 640; ms += 16) sync(ms);
  sim.mix.seek(1320);
  expect(pose()).toEqual(want);
});

it('bounds reduced-motion catch-up and does not repeat it when motion resumes', () => {
  let reduced = true;
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    stepMs: 16,
    maxDt: 48,
    reduce: () => reduced,
  });
  const step = vi.spyOn(R2.World.prototype, 'step');
  try {
    sim.sync(0);
    sim.sync(15.99);
    expect(step).not.toHaveBeenCalled();
    sim.sync(160);
    expect(step).toHaveBeenCalledTimes(3);
    reduced = false;
    sim.sync(176);
    expect(step).toHaveBeenCalledTimes(4);
  } finally {
    step.mockRestore();
    sim.close();
  }
});

it('uses the sync that actually reached a fractional fixed-step boundary', () => {
  const { ball, vx, sync } = stepped(1000 / 60);
  let force = 0;
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  sync(0);
  sync(16.66);
  force = 60;
  sync(17);
  expect(vx()).toBeCloseTo(1, 6);
});

it('retains the force used before seeking into a frame that took several steps', () => {
  const { sim, ball, vx, sync } = stepped();
  let force = 100;
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  sync(0);
  sync(48);
  expect(vx()).toBeCloseTo(4.8, 5);
  sim.mix.seek(1024);
  expect(vx()).toBeCloseTo(1.6, 5);
  force = 200;
  sync(72);
  expect(vx()).toBeCloseTo(8, 5);
  sim.mix.seek(1016);
  expect(vx()).toBeCloseTo(1.6, 5);
});

it.each([false, true])(
  'keeps the inputs a long frame took up to a seek into it, played on inside it, with a taped write %s',
  (taped) => {
    const { sim, ball, vx, sync } = stepped(10);
    let force = 100;
    const drive = ball.drive({
      patch: patch<object, Pose2>(0, () => ({ force: [force, 0] }), { writes: ['force'] }),
    });
    sync(0);
    sync(60);
    expect(vx()).toBeCloseTo(6, 5);
    sim.mix.seek(1030);
    force = 200;
    if (taped) drive.weight = 1;
    sync(70);
    // Three steps at 100, then one at 200; a replay from the copy at 0 takes the same.
    expect(vx()).toBeCloseTo(5, 5);
    sim.mix.seek(1040);
    expect(vx()).toBeCloseTo(5, 5);
    sim.mix.seek(1030);
    expect(vx()).toBeCloseTo(3, 5);
  },
);

it('restores each recorded frame’s fixed steps under maxDt', () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    stepMs: 16,
    maxDt: 96,
    history: { ms: 10_000, every: 250, tape },
  });
  try {
    const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
    const poses = new Map<number, number[]>();
    for (let t = 0; t <= 240; t += 16) {
      sim.sync(t);
      poses.set(t, [...sim.mix.probe(ball).position]);
    }
    sim.mix.seek(192);
    expect(sim.mix.probe(ball).position).toEqual(poses.get(192));
  } finally {
    sim.close();
  }
});

it("pushes the world's first step by the frame that takes it after steps before the first sync", () => {
  const { sim, ball, vx, sync } = stepped();
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [10, 0] }), { writes: ['force'] }),
  });
  for (let n = 0; n < 3; n++) sim.step();
  sync(0);
  sync(16);
  expect(vx()).toBeCloseTo(0.16, 6);
});

/** A 1 kg ball with gravity off on 10 ms steps, pushed by the host's `force`, on a 20 ms grid. */
function gridded(on: 'mix' | 'transport' | 'later') {
  const history = { ms: 10_000, every: 50, tape };
  const t = on === 'transport' ? transport({ history, grid: 20 }) : undefined;
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    name: 'gridded',
    ...(t === undefined ? { history } : { transport: t }),
    ...(on === 'mix' ? { grid: 20 } : {}),
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  const host = { force: 0 };
  ball.drive({
    patch: patch<object, Pose2>(0, () => ({ force: [host.force, 0] }), { writes: ['force'] }),
  });
  return {
    sim,
    ball,
    host,
    x: () => sim.mix.probe(ball).position[0] as number,
    vx: () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x,
    sync(ms: number) {
      if (t === undefined) sim.sync(ms);
      else {
        t.sync(ms);
        sim.step();
      }
    },
    seek: (ms: number) => (t ?? sim.mix).seek(ms),
  };
}

it.each(['mix', 'transport', 'later'] as const)(
  'steps and shows the world at the time a grid rounds to, set on the %s',
  (on) => {
    const g = gridded(on);
    g.sync(0);
    if (on === 'later') g.sim.mix.grid = 20;
    g.sync(15);
    expect(g.vx()).toBe(0);
    g.host.force = 100;
    // Both steps to 20 ms are taken by this frame, so both take the force it reads.
    g.sync(25);
    expect(g.vx()).toBeCloseTo(2, 5);
    const x = g.x();
    expect(x).toBeGreaterThan(0);
    g.host.force = 0;
    g.sync(35);
    expect(g.vx()).toBeCloseTo(2, 5);
    expect(g.x()).toBe(x);
    // Made in the cell from 20, it lands on the step from there, as a cue would show from there.
    g.ball.impulse([1, 0]);
    g.sync(45);
    expect(g.vx()).toBeCloseTo(3, 5);
    for (let ms = 55; ms <= 205; ms += 10) g.sync(ms);
    const far = g.x();
    g.seek(33);
    expect(g.vx()).toBeCloseTo(2, 5);
    expect(g.x()).toBe(x);
    g.seek(205);
    expect(g.vx()).toBeCloseTo(3, 5);
    expect(g.x()).toBe(far);
    g.sim.close();
  },
);

it.each(['mix', 'transport', 'later'] as const)(
  'steps and shows the world at the time a grid rounds to, set on the %s',
  (on) => {
    const g = gridded(on);
    g.sync(0);
    if (on === 'later') g.sim.mix.grid = 20;
    g.sync(15);
    expect(g.vx()).toBe(0);
    g.host.force = 100;
    // Both steps to 20 ms are taken by this frame, so both take the force it reads.
    g.sync(25);
    expect(g.vx()).toBeCloseTo(2, 5);
    const x = g.x();
    expect(x).toBeGreaterThan(0);
    g.host.force = 0;
    g.sync(35);
    expect(g.vx()).toBeCloseTo(2, 5);
    expect(g.x()).toBe(x);
    // Made in the cell from 20, it lands on the step from there, as a cue would show from there.
    g.ball.impulse([1, 0]);
    g.sync(45);
    expect(g.vx()).toBeCloseTo(3, 5);
    for (let ms = 55; ms <= 205; ms += 10) g.sync(ms);
    const far = g.x();
    g.seek(33);
    expect(g.vx()).toBeCloseTo(2, 5);
    expect(g.x()).toBe(x);
    g.seek(205);
    expect(g.vx()).toBeCloseTo(3, 5);
    expect(g.x()).toBe(far);
    g.sim.close();
  },
);

it('pushes the steps a seek forward takes past the last frame by the controls it lands on', () => {
  const run = (go: (sim: ReturnType<typeof stepped>) => void) => {
    const s = stepped(10);
    s.sync(0);
    s.ball.drive({
      patch: patch<object, Pose2>(100, () => ({ force: [10, 0] }), { writes: ['force'] }),
    });
    for (let ms = 10; ms <= 50; ms += 10) s.sync(ms);
    go(s);
    const got = [s.vx(), s.sim.mix.probe(s.ball).position[0]];
    s.sync(520);
    s.sim.mix.seek(1300);
    got.push(s.vx());
    s.sim.close();
    return got;
  };
  const synced = run((s) => s.sync(500));
  expect(synced[0]).toBeCloseTo(0.5, 5);
  expect(run((s) => s.sim.mix.seek(1500))).toEqual(synced);
});

it("shows a transport's own listener a seek past the last frame pushed as it will replay", () => {
  const t = transport({ history: { ms: 10_000, every: 250, tape } });
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    stepMs: 10,
    name: 'heard',
    transport: t,
  });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  ball.drive({
    patch: patch<object, Pose2>(100, () => ({ force: [10, 0] }), { writes: ['force'] }),
  });
  const vx = () => (sim.world() as unknown as R2.World).getRigidBody(0).linvel().x;
  for (let ms = 0; ms <= 50; ms += 10) {
    t.sync(ms);
    sim.step();
  }
  // Made since the last frame, it starts a future of its own.
  ball.impulse([1, 0]);
  const heard: number[] = [];
  t.onSeek(() => heard.push(vx()));
  t.seek(500);
  t.seek(300);
  expect(heard[0]).toBeCloseTo(1.5, 5);
  expect(heard[1]).toBeCloseTo(1.5, 5);
  sim.close();
});

it.each(['on', 'then off', 'then on'] as const)(
  'restores each recorded frame’s capped steps with reduced motion %s',
  (how) => {
    let reduce = how !== 'then on';
    const sim = physics<Pose2>(kit<Pose2>(channels2), {
      rapier: R2,
      stepMs: 16,
      maxDt: 48,
      reduce: () => reduce,
      history: { ms: 10_000, every: 250, tape },
    });
    const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
    const poses = new Map<number, number[]>();
    const play = (t: number) => {
      sim.sync(t);
      poses.set(t, [...sim.mix.probe(ball).position]);
    };
    for (let t = 0; t <= 80; t += 16) play(t);
    if (how !== 'on') reduce = !reduce;
    // One frame long enough for the cap to drop some of its steps.
    for (let t = 176; t <= 320; t += 16) play(t);
    // Forward again too, but at full motion, where the engine and not the driver caps the steps.
    for (const t of [240, 224, 176, 160, 80, ...(how === 'then off' ? [] : [224])]) {
      sim.mix.seek(t);
      const want = poses.get(t);
      if (want !== undefined) expect([t, ...sim.mix.probe(ball).position]).toEqual([t, ...want]);
    }
    sim.close();
  },
);

it('replays the original step cap after a seek splits a long frame', () => {
  const { sim, x } = swung({ reduce: true, maxDt: 50 });
  sim.sync(1000);
  sim.sync(1100);
  sim.mix.announce('end');
  const original = x();
  sim.mix.seek(1000);
  sim.mix.seek(1050);
  sim.mix.seek(1000);
  sim.mix.seek(1100);
  expect(x()).toEqual(original);
});

it('replays a new frame cap after playing on from the middle of a long frame', () => {
  const { sim, x } = swung({ reduce: true, maxDt: 50 });
  sim.sync(1000);
  sim.sync(1100);
  const original = x();
  sim.mix.seek(1000);
  sim.mix.seek(1050);
  sim.sync(1150);
  sim.mix.announce('played on');
  const played = x();
  expect(played).not.toEqual(original);
  sim.mix.seek(1000);
  sim.mix.seek(1100);
  expect(x()).toEqual(played);
});
