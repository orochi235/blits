import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, type Vec, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Patch } from '../../../src/types.js';
import { color, ink, oklab } from '../../../src/values/color/color.js';
import { affine, matrix } from '../../../src/values/geometry/affine.js';
import { angle, quat } from '../../../src/values/geometry/rotation.js';
import { shortWay } from '../../../src/values/geometry/turns.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { memoryStore } from '../../store.js';

interface Pose {
  r: number;
  e: number[];
  q: number[];
  c: number[];
  m: number[];
}
interface Part {
  id: string;
}
const TURN = 2 * Math.PI;
const CH = {
  r: angle({ turn: TURN }),
  e: vec(2, angle({ turn: 360 })),
  q: quat(),
  c: color(),
  m: affine(),
};
const K = kit<Pose>(CH);
const a = { id: 'a' };

/** How far along from 0 to 1 a spring of these constants is `ms` after release at rest: RK4. */
function along(k: number, c: number, ms: number): number {
  let x = 0;
  let v = 0;
  const h = 1e-5;
  const f = (xx: number, vv: number) => -k * (xx - 1) - c * vv;
  const steps = Math.round(ms / 1000 / h);
  for (let i = 0; i < steps; i++) {
    const k1x = v;
    const k1v = f(x, v);
    const k2x = v + (h / 2) * k1v;
    const k2v = f(x + (h / 2) * k1x, v + (h / 2) * k1v);
    const k3x = v + (h / 2) * k2v;
    const k3v = f(x + (h / 2) * k2x, v + (h / 2) * k2v);
    const k4x = v + h * k3v;
    const k4v = f(x + h * k3x, v + h * k3v);
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return x;
}

/** Plays `patch` on its own mix, lanes on or off, and probes `a` at each of `times`. */
function play<C extends keyof Pose>(
  patch: Patch<Part, Pose, void>,
  channel: C,
  times: readonly number[],
  lanes = true,
): Pose[C][] {
  const m = mix<Part, Pose>(K, { name: `space ${channel}`, lanes });
  m.cue({ patch });
  const out: Pose[C][] = [];
  for (const t of times) {
    m.sync(t);
    out.push(m.probe(a)[channel]);
  }
  return out;
}

const TIMES = [0, 40, 120, 250, 400, 700, 1200];
const K_ = 180;
const C_ = 12;

/** Two quaternions as one rotation: equal, or equal once one is negated. */
function sameRotation(p: readonly number[], q: readonly number[], digits = 9): void {
  const dot = p.reduce((s, x, i) => s + x * (q[i] as number), 0);
  const sign = dot < 0 ? -1 : 1;
  for (let i = 0; i < 4; i++) expect(p[i] as number).toBeCloseTo(sign * (q[i] as number), digits);
}

const near = (got: readonly number[], want: readonly number[], digits = 9) => {
  for (let i = 0; i < want.length; i++)
    expect(got[i] as number).toBeCloseTo(want[i] as number, digits);
};

describe('a motion on an angle', () => {
  it('takes the same half-turn direction as a keyed angle', () => {
    const got = play(
      tween<Part, Pose>('r', { from: 0, to: TURN / 2, ms: 100, ease: 'linear' }),
      'r',
      [0, 50],
    );
    expect(got[1]).toBeCloseTo(CH.r.lerp(0, TURN / 2, 0.5), 12);
  });

  it('tweens the short way across ±π, as the channel lerps', () => {
    const got = play(
      tween<Part, Pose>('r', { from: 3, to: -3, ms: 1000, ease: 'linear' }),
      'r',
      TIMES,
    );
    TIMES.forEach((t, i) => {
      const want = CH.r.lerp(3, -3, Math.min(t / 1000, 1));
      expect(shortWay((got[i] as number) - want, TURN)).toBeCloseTo(0, 12);
      expect(Math.abs(got[i] as number)).toBeGreaterThan(2.9);
    });
  });

  it('springs the short way across ±π, along the channel lerp', () => {
    const got = play(
      spring<Part, Pose>('r', { from: 3, to: -3, stiffness: K_, damping: C_, settle: 0 }),
      'r',
      TIMES,
    );
    TIMES.forEach((t, i) => {
      const want = CH.r.lerp(3, -3, along(K_, C_, t));
      expect(shortWay((got[i] as number) - want, TURN)).toBeCloseTo(0, 6);
    });
  });

  it('glides as far as it is flung, turns and all', () => {
    const got = play(
      glide<Part, Pose>('r', { from: 3, velocity: 40, ms: 500, settle: 0 }),
      'r',
      [0, 20_000],
    );
    // The pose is the angle's fold, which may answer a whole number of turns away.
    expect(shortWay((got[1] as number) - 23, TURN)).toBeCloseTo(0, 9);
    const s = glide<Part, Pose>('r', { from: 3, velocity: 40, ms: 500, settle: 0 });
    play(s, 'r', [0, 20_000]);
    expect(s.read(a)?.value).toBeCloseTo(23, 9);
  });

  it('heads the short way on each axis of a vec of angles', () => {
    const t = tween<Part, Pose, number[]>('e', {
      from: [350, 10],
      to: [10, 350],
      ms: 100,
      ease: 'linear',
    });
    const m = mix<Part, Pose>(K, { name: 'vec of angles' });
    m.cue({ patch: t });
    m.sync(0);
    m.probe(a);
    m.sync(50);
    m.probe(a);
    near(t.read(a)?.value as number[], [360, 0]);
    m.sync(100);
    m.probe(a);
    near(t.read(a)?.value as number[], [370, -10]);
  });

  it('gives the same angles to the bit on lanes and off', () => {
    const make = () =>
      spring<Part, Pose>('r', { from: 3, to: -3, stiffness: K_, damping: C_, settle: 0 });
    const on = play(make(), 'r', TIMES, true);
    const off = play(make(), 'r', TIMES, false);
    for (let i = 0; i < TIMES.length; i++) expect(Object.is(on[i], off[i])).toBe(true);
  });
});

/** A unit quaternion turning `rad` about `axis`. */
function about(axis: readonly number[], rad: number): number[] {
  const n = Math.hypot(...axis);
  const s = Math.sin(rad / 2) / n;
  return [
    (axis[0] as number) * s,
    (axis[1] as number) * s,
    (axis[2] as number) * s,
    Math.cos(rad / 2),
  ];
}
/** `a ⊗ b`. */
function times(a: readonly number[], b: readonly number[]): number[] {
  const [ax, ay, az, aw] = a as [number, number, number, number];
  const [bx, by, bz, bw] = b as [number, number, number, number];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

describe('a motion on a quat', () => {
  it('takes the same exact half-turn arc for either sign of either endpoint', () => {
    const identity: Vec<4> = [0, 0, 0, 1];
    const half: Vec<4> = [0, 0, 1, 0];
    const want = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
    for (const a of [identity, identity.map((x) => -x) as Vec<4>]) {
      for (const b of [half, half.map((x) => -x) as Vec<4>]) {
        sameRotation(CH.q.lerp(a, b, 0.5), want);
        for (const lanes of [true, false]) {
          const got = play(
            tween<Part, Pose, number[]>('q', { from: a, to: b, ms: 100, ease: 'linear' }),
            'q',
            [0, 50],
            lanes,
          );
          sameRotation(got[1] as number[], want);
        }
      }
    }
  });

  it('agrees with quat interpolation when normalization would nudge a half-turn dot', () => {
    const x = 0.7771459614569708;
    const w = 0.6293203910498375;
    const from: Vec<4> = [x, 0, 0, w];
    const to: Vec<4> = [w, 0, 0, -x];
    const got = play(
      tween<Part, Pose, number[]>('q', { from, to, ms: 100, ease: 'linear' }),
      'q',
      [0, 50],
    );
    sameRotation(got[1] as number[], CH.q.lerp(from, to, 0.5));
  });

  it('thresholds drift on the rotation vector so pure body-X spin stays on its axis', () => {
    const w = Math.sqrt(0.99);
    const from = [0, 0, 0.1, w];
    const got = play(
      spring<Part, Pose, number[]>('q', {
        from,
        to: from,
        velocity: [w / 2, 0.05, 0, 0],
        stiffness: 0,
        damping: 0,
        settle: 0.1,
      }),
      'q',
      [0, 100],
    );
    sameRotation(got[1] as number[], times(from, [Math.sin(0.05), 0, 0, Math.cos(0.05)]));
  });

  it('keeps its arc when custom easing probes a different rotation motion', () => {
    const other = mix<Part, Pose>(K, { lanes: false });
    other.cue({
      patch: spring<Part, Pose, number[]>('q', {
        from: [0, 0, 0, 1],
        to: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      }),
    });
    other.sync(0);
    other.sync(50);
    const got = play(
      tween<Part, Pose, number[]>('q', {
        from: [0, 0, 0, 1],
        to: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
        ms: 100,
        ease: (u) => {
          other.probe(a);
          return u;
        },
      }),
      'q',
      [0, 50],
      false,
    );
    sameRotation(got[1] as number[], [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)]);
  });

  const FROM = about([0, 0, 1], 0.3) as Vec<4>;
  // 170° away, and written on the far side of the sphere from FROM.
  const TO = times(FROM, about([1, 1, 0], (170 * Math.PI) / 180)).map((x) => -x) as Vec<4>;

  it('tweens along the arc the channel lerps on, staying a unit quaternion', () => {
    const got = play(
      tween<Part, Pose, number[]>('q', { from: FROM, to: TO, ms: 1000, ease: 'linear' }),
      'q',
      TIMES,
    );
    TIMES.forEach((t, i) => {
      const q = got[i] as number[];
      sameRotation(q, CH.q.lerp(FROM, TO, Math.min(t / 1000, 1)));
      expect(Math.hypot(...q)).toBeCloseTo(1, 12);
    });
  });

  it('springs along that arc, overshooting past the target on it', () => {
    const got = play(
      spring<Part, Pose, number[]>('q', {
        from: FROM,
        to: TO,
        stiffness: K_,
        damping: C_,
        settle: 0,
      }),
      'q',
      TIMES,
    );
    TIMES.forEach((t, i) => {
      sameRotation(got[i] as number[], CH.q.lerp(FROM, TO, along(K_, C_, t)), 6);
    });
  });

  it('glides about the axis it is flung round, past a half turn', () => {
    const w = 20;
    const velocity = times(FROM, [0, 0, w / 2, 0]).map((x) => x / 1);
    const got = play(
      glide<Part, Pose, number[]>('q', { from: FROM, velocity, ms: 500, settle: 0 }),
      'q',
      [100, 30_000],
    );
    sameRotation(got[0] as number[], times(FROM, about([0, 0, 1], w * 0.5 * (1 - Math.exp(-0.2)))));
    sameRotation(got[1] as number[], times(FROM, about([0, 0, 1], w * 0.5)));
  });

  it('reads a velocity that is the rate of its value, and keeps both through a retarget', () => {
    const s = spring<Part, Pose, number[]>('q', {
      from: FROM,
      to: TO,
      stiffness: K_,
      damping: C_,
      settle: 0,
    });
    const m = mix<Part, Pose>(K, { name: 'quat retarget', history: { ms: 5000 } });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    s.to(a, about([0, 1, 0], -2), 150);
    m.sync(400);
    m.probe(a);
    for (const t of [80, 150, 260]) {
      const h = 1e-4;
      const lo = s.read(a, t - h)?.value as number[];
      const hi = s.read(a, t + h)?.value as number[];
      const rate = lo.map((x, i) => ((hi[i] as number) - x) / ((2 * h) / 1000));
      near(s.read(a, t + (t === 150 ? h : 0))?.velocity as number[], rate, 3);
    }
    near(s.read(a, 150 + 1e-6)?.value as number[], s.read(a, 150 - 1e-6)?.value as number[], 6);
  });
});

describe('a motion on an oklab color', () => {
  const RED = oklab(0xff0000);
  const BLUE = oklab(0x0000ff);

  it('tweens and springs along the channel lerp', () => {
    const t = play(
      tween<Part, Pose, number[]>('c', { from: RED, to: BLUE, ms: 1000, ease: 'linear' }),
      'c',
      TIMES,
    );
    const s = play(
      spring<Part, Pose, number[]>('c', {
        from: RED,
        to: BLUE,
        stiffness: K_,
        damping: C_,
        settle: 0,
      }),
      'c',
      TIMES,
    );
    TIMES.forEach((ms, i) => {
      near(t[i] as number[], CH.c.lerp(RED, BLUE, Math.min(ms / 1000, 1)), 12);
      near(s[i] as number[], CH.c.lerp(RED, BLUE, along(K_, C_, ms)), 6);
    });
  });

  it('glides in a straight line', () => {
    const v = [0.1, -0.05, 0.02, 0];
    const got = play(
      glide<Part, Pose, number[]>('c', { from: RED, velocity: v, ms: 300, settle: 0 }),
      'c',
      [20_000],
    );
    near(
      got[0] as number[],
      RED.map((x, i) => x + (v[i] as number) * 0.3),
    );
  });
});

describe('a motion on an affine', () => {
  const FROM = matrix({ x: 10, rotate: 3, scaleX: 0.5 });
  const TO = matrix({ y: -40, rotate: -3, scaleX: 2, skew: 0.2 });

  it('tweens and springs by parts, as the channel lerps', () => {
    const t = play(
      tween<Part, Pose, number[]>('m', { from: FROM, to: TO, ms: 1000, ease: 'linear' }),
      'm',
      TIMES,
    );
    const s = play(
      spring<Part, Pose, number[]>('m', {
        from: FROM,
        to: TO,
        stiffness: K_,
        damping: C_,
        settle: 0,
      }),
      'm',
      TIMES,
    );
    TIMES.forEach((ms, i) => {
      near(t[i] as number[], CH.m.lerp(FROM, TO, Math.min(ms / 1000, 1)), 9);
      near(s[i] as number[], CH.m.lerp(FROM, TO, along(K_, C_, ms)), 6);
    });
  });

  it('reads a velocity that is the rate of its value, and keeps both through a push', () => {
    const s = spring<Part, Pose, number[]>('m', { from: FROM, to: TO, stiffness: K_, damping: C_ });
    const m = mix<Part, Pose>(K, { name: 'affine push', history: { ms: 5000 } });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    s.push(a, [1, -2, 0.5, 3, 40, -10], 150);
    m.sync(400);
    m.probe(a);
    for (const t of [80, 260]) {
      const h = 1e-4;
      const lo = s.read(a, t - h)?.value as number[];
      const hi = s.read(a, t + h)?.value as number[];
      const rate = lo.map((x, i) => ((hi[i] as number) - x) / ((2 * h) / 1000));
      near(s.read(a, t)?.velocity as number[], rate, 3);
    }
    near(s.read(a, 150 + 1e-6)?.value as number[], s.read(a, 150 - 1e-6)?.value as number[], 4);
    near(s.read(a, 150)?.velocity as number[], [1, -2, 0.5, 3, 40, -10], 9);
  });
});

describe('a retarget in a space', () => {
  it('on an angle heads the short way from where the subject is', () => {
    const s = spring<Part, Pose>('r', { from: 0.2, to: 0.2, stiffness: K_, damping: C_ });
    const m = mix<Part, Pose>(K, { name: 'angle retarget' });
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    s.to(a, 6);
    for (let t = 16; t <= 4000; t += 16) {
      m.sync(t);
      m.probe(a);
      expect(Math.abs(s.read(a)?.value as number)).toBeLessThan(0.6);
    }
    expect(s.read(a)?.value).toBeCloseTo(6 - TURN, 9);
  });

  for (const [name, by] of [
    ['one scale', (s: number) => matrix({ scaleX: s })],
    ['both scales', (s: number) => matrix({ scale: s })],
    [
      'both scales, turned and sheared',
      (s: number) => matrix({ scale: s, rotate: 2.5, skew: 0.3 }),
    ],
  ] as const)
    describe(`on an affine with ${name} overshot past 0`, () => {
      const TO = by(0.05);
      const springy = () =>
        spring<Part, Pose, number[]>('m', {
          from: by(1),
          to: TO,
          stiffness: 170,
          damping: 2,
          settle: 0,
        });
      type Springy = ReturnType<typeof springy>;
      const TIMES = Array.from({ length: 51 }, (_, i) => i * 16);
      const run = (change?: (s: Springy, t: number) => void, history = false) => {
        const s = springy();
        const store = memoryStore();
        const m = mix<Part, Pose>(K, {
          name: 'overshot',
          ...(history && { history: { ms: 200, tape, store }, keyOf: (x: Part) => x.id }),
        });
        m.cue({ patch: s });
        const out = TIMES.map((t) => {
          change?.(s, t);
          m.sync(t);
          return [...m.probe(a).m];
        });
        return { out, m, s };
      };
      const same = (got: readonly number[][], want: readonly number[][], digits = 6) => {
        want.forEach((w, i) => {
          near(got[i] as number[], w, digits);
        });
      };
      const { out: plain } = run();
      const again = (s: Springy, t: number) => {
        if (t === 240) s.to(a, TO, 240);
      };

      it('plays on as if nothing changed, retargeted once or every frame', () => {
        expect((plain[15] as number[])[0] as number).not.toBeCloseTo(by(0.05)[0], 2);
        same(run(again).out, plain);
        same(run((s, t) => t > 0 && s.to(a, TO, t)).out, plain);
      });

      it('moves a little for a target moved a little', () => {
        const near = run((s, t) => {
          if (t === 240) s.to(a, by(0.0501), 240);
        });
        same(near.out, plain, 2);
      });

      it('keeps its form through a push', () => {
        const pushed = run((s, t) => {
          if (t === 240) s.push(a, s.read(a, 240)?.velocity as number[], 240);
        });
        same(pushed.out, plain);
      });

      it('keeps it sought back, read back, and paged', async () => {
        const { out, m, s } = run((spr, t) => {
          again(spr, t);
          if (t === 288) spr.to(a, TO, 288);
        }, true);
        same(out, plain);
        near(m.project(700).probe(a).m, plain[Math.round(704 / 16)] as number[], 1);
        for (const t of [720, 480, 320, 256, 128]) {
          await m.prepare(t);
          m.seek(t);
          near(m.probe(a).m, plain[t / 16] as number[], 6);
        }
        for (let i = 9; i <= 30; i++) {
          m.sync(800 + (i - 8) * 16);
          near(m.probe(a).m, plain[i] as number[], 6);
        }
        expect(s.read(a)).toBeDefined();
      });

      it('keeps it as a member of a vec', () => {
        interface Two {
          p: number[];
        }
        const P = kit<Two>({
          p: vec([sum(), affine(), affine()]) as never,
        });
        const play = (retarget: boolean) => {
          const s = spring<Part, Two, number[]>('p', {
            from: [0, ...matrix({ rotate: 1 }), ...by(1)],
            to: [1, ...matrix({ rotate: 1.2 }), ...TO],
            stiffness: 170,
            damping: 2,
            settle: 0,
          });
          const m = mix<Part, Two>(P, { name: 'overshot members' });
          m.cue({ patch: s });
          return TIMES.map((t) => {
            if (retarget && t === 240) s.to(a, [1, ...matrix({ rotate: 1.2 }), ...TO], 240);
            m.sync(t);
            return [...m.probe(a).p];
          });
        };
        same(play(true), play(false));
      });
    });

  for (const rotate of [0, 1, 2.5])
    for (const [name, gone] of [
      ['nothing', { scale: 0 }],
      ['a line along x', { scaleX: 0.05, scaleY: 0 }],
      ['a line along y', { scaleX: 0, scaleY: 0.05 }],
    ] as const)
      it(`on an affine turned ${rotate}, sent back while overshot past ${name}, comes back through 0`, () => {
        const s = spring<Part, Pose, number[]>('m', {
          from: matrix({ rotate }),
          to: matrix({ ...gone, rotate }),
          stiffness: 170,
          damping: 2,
          settle: 0,
        });
        const m = mix<Part, Pose>(K, { name: 'gone and back' });
        m.cue({ patch: s });
        // How far the x axis strays from the line it lay along, and the least it reaches along it.
        let off = 0;
        let least = 1;
        for (let t = 0; t <= 480; t += 8) {
          if (t === 200) s.to(a, matrix({ rotate }), 200);
          m.sync(t);
          const [x, y] = m.probe(a).m as unknown as [number, number];
          if (t < 200) continue;
          off = Math.max(off, Math.abs(-Math.sin(rotate) * x + Math.cos(rotate) * y));
          least = Math.min(least, Math.cos(rotate) * x + Math.sin(rotate) * y);
        }
        expect(least).toBeLessThan(-0.1);
        expect(off).toBeLessThan(1e-6);
      });

  for (const [name, from, to] of [
    ['shrinks to nothing', { rotate: 2.5 }, { rotate: 2.5, scale: 0 }],
    ['grows from nothing', { rotate: 2.5, scale: 0 }, { rotate: 2.5 }],
  ] as const)
    it(`on a turned affine that ${name} does not turn it, nor does its lerp`, () => {
      const turned = (v: ArrayLike<number>) =>
        Math.sin(2.5) * (v[0] as number) - Math.cos(2.5) * (v[1] as number);
      const half = affine().lerp?.(matrix(from), matrix(to), 0.5) as ArrayLike<number>;
      near(Array.from(half), matrix({ rotate: 2.5, scale: 0.5 }), 9);
      for (const patch of [
        tween<Part, Pose, number[]>('m', { from: matrix(from), to: matrix(to), ms: 200 }),
        spring<Part, Pose, number[]>('m', { from: matrix(from), to: matrix(to) }),
      ]) {
        const m = mix<Part, Pose>(K, { name });
        m.cue({ patch });
        for (let t = 0; t <= 400; t += 16) {
          m.sync(t);
          expect(turned(m.probe(a).m)).toBeCloseTo(0, 9);
        }
      }
    });

  it('on an affine sent back from a mirrored target takes the nearer way, as before', () => {
    const s = spring<Part, Pose, number[]>('m', {
      from: matrix({}),
      to: matrix({ scaleX: -1 }),
      stiffness: 170,
      damping: 26,
    });
    const m = mix<Part, Pose>(K, { name: 'mirrored and back' });
    m.cue({ patch: s });
    for (let t = 0; t <= 1200; t += 8) {
      if (t === 80) s.to(a, matrix({}), 80);
      m.sync(t);
      const [, b, , d] = m.probe(a).m as unknown as [number, number, number, number];
      // It never turns: the x axis stays along x, and y is untouched.
      expect(b).toBeCloseTo(0, 9);
      expect(d).toBeCloseTo(1, 9);
    }
  });

  it('on an affine sent somewhere else starts from what the matrix shows', () => {
    const s = spring<Part, Pose, number[]>('m', {
      from: matrix({}),
      to: matrix({ scale: 0.05 }),
      stiffness: 170,
      damping: 2,
      settle: 0,
    });
    const m = mix<Part, Pose>(K, { name: 'overshot and turned' });
    m.cue({ patch: s });
    for (let t = 0; t < 240; t += 16) {
      m.sync(t);
      m.probe(a);
    }
    // Overshot, the subject shows a half turn, which this target is.
    s.to(a, matrix({ scale: 1, rotate: Math.PI }), 240);
    let least = Number.POSITIVE_INFINITY;
    for (let t = 240; t <= 400; t += 8) {
      m.sync(t);
      least = Math.min(least, -(m.probe(a).m[0] as number));
    }
    expect(least).toBeGreaterThan(0);
  });
});

describe('a spring with no stiffness in a space', () => {
  const RED = oklab(0xff0000);
  const cases = [
    { ch: 'q', from: about([0, 0, 1], 0.3), v: [0.4, -0.2, 1.1, 0.05] },
    { ch: 'm', from: matrix({ x: 5, rotate: 1, scaleX: 2 }), v: [0.3, 0.1, -0.5, 0.2, 40, -9] },
    { ch: 'c', from: RED, v: [0.1, -0.05, 0.02, 0] },
  ] as const;
  for (const { ch, from, v } of cases)
    it(`coasts as a glide does on ${ch}`, () => {
      const s = spring<Part, Pose, number[]>(ch, {
        from: [...from],
        to: [...from],
        velocity: [...v],
        stiffness: 0,
        damping: 4,
        settle: 0,
      });
      const g = glide<Part, Pose, number[]>(ch, {
        from: [...from],
        velocity: [...v],
        ms: 250,
        settle: 0,
      });
      const got = play(s, ch, TIMES);
      const want = play(g, ch, TIMES);
      TIMES.forEach((_, i) => {
        near(got[i] as number[], want[i] as number[], 12);
      });
    });

  it('on an ink coasts round the hue as a glide does', () => {
    const KI = kit<{ i: number[] }>({ i: ink() });
    const RED = oklab(0xff0000);
    const v = [0, 0.05, 0.1, 0];
    const both = [
      spring<Part, { i: number[] }, number[]>('i', {
        from: RED,
        to: RED,
        velocity: v,
        stiffness: 0,
        damping: 2,
        settle: 0,
      }),
      glide<Part, { i: number[] }, number[]>('i', { from: RED, velocity: v, ms: 500, settle: 0 }),
    ].map((p) => {
      const m = mix<Part, { i: number[] }>(KI, { name: 'ink coast' });
      m.cue({ patch: p });
      return TIMES.map((t) => {
        m.sync(t);
        return m.probe(a).i;
      });
    });
    TIMES.forEach((_, i) => {
      near(both[0]?.[i] as number[], both[1]?.[i] as number[], 12);
    });
  });
});

describe('a motion in a space', () => {
  it('plays the same live, projected and sought', () => {
    const s = spring<Part, Pose, number[]>('q', {
      from: about([0, 0, 1], 0.3),
      to: about([1, 0, 0], 2.5),
      stiffness: K_,
      damping: C_,
    });
    const m = mix<Part, Pose>(K, { name: 'quat seek', history: { ms: 5000, tape } });
    m.cue({ patch: s });
    const live = new Map<number, number[]>();
    for (let t = 0; t <= 800; t += 16) {
      if (t === 160) s.to(a, about([0, 1, 0], -2.5));
      if (t === 320) s.push(a, [0.5, 0, 0, 0]);
      m.sync(t);
      live.set(t, m.probe(a).q);
    }
    m.seek(48);
    for (const t of [96, 208, 400, 800]) expect(m.project(t).probe(a).q).toEqual(live.get(t));
    m.seek(400);
    expect(m.probe(a).q).toEqual(live.get(400));
  });

  it('refuses bounds on a glide over a quat or an affine', () => {
    const m = mix<Part, Pose>(K, { name: 'bounds' });
    for (const ch of ['q', 'm'] as const) {
      const n = ch === 'q' ? 4 : 6;
      const g = glide<Part, Pose, number[]>(ch, {
        from: new Array(n).fill(0),
        bounds: [new Array(n).fill(-1), new Array(n).fill(1)],
      });
      expect(() => m.cue({ patch: g })).toThrow(/bounds/);
    }
  });
});
