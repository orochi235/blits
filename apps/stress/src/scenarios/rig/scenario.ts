import { input, mix, patch, type Vec } from '@msb235/blits';
import { rng } from '@stress/rng';
import type { Finding, Make, Scenario } from '@stress/scenario';
import {
  ARM,
  axisAngle,
  BONES,
  type Bone,
  CLIPS,
  clip,
  isArm,
  type Pose,
  RIG,
  type Track,
  track,
  unitAxis,
} from './clips';
import {
  angle,
  type Member,
  meanBlend,
  offset,
  posBlend,
  roleBlend,
  sample,
  samplePos,
} from './expect';
import { crossfade } from './gait';
import { draw } from './view';

const FRAME_MS = 1000 / 60;
const PER_SIZE = 10;
const CROSSFADE_MS = 400;
const REACH = { rise: 300, hold: 800, fall: 300 };
const CHECKS = 30;
/** Radians a bone's rotation may stand off its role's blend. */
const TOL = 1e-6;
const POS_TOL = 1e-9;
const MAX_FAILS = 10;

export const MAX_RIG_SIZE = 20;

export const rig: Make = ({ seed, size, lanes, frames = 3600, browser }) => {
  if (!(size > 0 && size <= MAX_RIG_SIZE))
    throw new RangeError(`rig size must be greater than 0 and at most ${MAX_RIG_SIZE}`);
  const chars = Math.max(1, Math.round(size * PER_SIZE));
  const n = chars * BONES;
  const rand = rng(seed);
  const pick = rng(seed ^ 0x5bd1e995);
  const during = new Set<number>();
  while (during.size < Math.min(CHECKS, frames)) during.add(pick.int(frames));
  const bones: Bone[] = Array.from({ length: n }, (_, i) => ({
    char: Math.floor(i / BONES),
    bone: i % BONES,
    i,
  }));
  const tracks: Track[][] = CLIPS.map((c) =>
    Array.from({ length: BONES }, () => track(rand, c.swing)),
  );
  const offsets = CLIPS.map((c) => Array.from({ length: chars }, () => rand.next() * c.ms));

  const W = new Float64Array(chars * CLIPS.length);
  const H = new Float64Array(chars);
  const gait = new Int32Array(chars);
  const nextGait = new Float64Array(chars);
  const reachAt = new Float64Array(chars);
  const ikRot: number[][] = [];
  const ikY = new Float64Array(chars * ARM.length);
  const reach = (c: number, at: number) => {
    reachAt[c] = at;
    for (let k = 0; k < ARM.length; k++) {
      ikRot[c * ARM.length + k] = axisAngle(unitAxis(rand), (rand.next() - 0.5) * 2);
      ikY[c * ARM.length + k] = 0.5 + rand.next();
    }
  };
  for (let c = 0; c < chars; c++) {
    gait[c] = rand.int(CLIPS.length);
    W[c * CLIPS.length + (gait[c] as number)] = 1;
    nextGait[c] = 500 + rand.next() * 2500;
    reach(c, rand.next() * 3000);
  }

  const m = mix<Bone, Pose>(RIG, { name: 'rig', lanes });
  const body = CLIPS.map((_, c) => input<Bone>((b) => W[b.char * CLIPS.length + c] as number));
  const armRot = CLIPS.map((_, c) =>
    input<Bone>((b) => (W[b.char * CLIPS.length + c] as number) * (1 - (H[b.char] as number))),
  );
  const ik = input<Bone>((b) => H[b.char] as number);
  CLIPS.forEach((c, k) => {
    for (let bone = 0; bone < BONES; bone++) {
      const t = tracks[k]?.[bone] as Track;
      const spec = {
        subjects: bones.filter((b) => b.bone === bone),
        loop: true,
        start: 0,
        seek: c.ms,
        stagger: (b: Bone) => offsets[k]?.[b.char] as number,
      };
      if (!isArm(bone)) {
        m.cue({ ...spec, patch: clip(t, c.ms, ['rot', 'pos']), role: 'pose', weight: body[k] });
        continue;
      }
      m.cue({ ...spec, patch: clip(t, c.ms, ['rot']), role: 'rot', weight: armRot[k] });
      const pos = clip(t, c.ms, ['pos']);
      m.cue({ ...spec, patch: pos, role: 'pos', weight: body[k], axes: { pos: [1, 0, 1] } });
      m.cue({ ...spec, patch: pos, role: 'pos', weight: armRot[k], axes: { pos: [0, 1, 0] } });
    }
  });
  const hold = patch<Bone, Pose>(
    0,
    (_, b) => ({ rot: ikRot[b.char * ARM.length + b.bone - (ARM[0] as number)] as Vec<4> }),
    { writes: ['rot'] },
  );
  m.cue({ patch: hold, subjects: bones.filter((b) => isArm(b.bone)), role: 'rot', weight: ik });
  const lift = patch<Bone, Pose>(
    0,
    (_, b) => ({ pos: [0, ikY[b.char * ARM.length + b.bone - (ARM[0] as number)] as number, 0] }),
    { writes: ['pos'] },
  );
  m.cue({
    patch: lift,
    subjects: bones.filter((b) => isArm(b.bone)),
    role: 'pos',
    weight: ik,
    axes: { pos: [0, 1, 0] },
  });

  const found: Finding[] = [];
  let last = -1;
  let finalized = false;
  let held = 0;
  let threeWay = 0;
  let checked = 0;
  let checkedDuring = 0;
  let fails = 0;
  let posFails = 0;
  let posWorst = 0;
  let meanWorst = 0;
  let rotWorst = 0;

  function drive(t: number): void {
    const rise = FRAME_MS / CROSSFADE_MS;
    for (let c = 0; c < chars; c++) {
      if (t >= (nextGait[c] as number)) {
        gait[c] = ((gait[c] as number) + 1 + rand.int(CLIPS.length - 1)) % CLIPS.length;
        const quick = rand.next() < 0.4;
        nextGait[c] = t + (quick ? 100 + rand.next() * 150 : 1200 + rand.next() * 2000);
      }
      crossfade(W, c * CLIPS.length, CLIPS.length, gait[c] as number, rise);
      let s = t - (reachAt[c] as number);
      if (s >= REACH.rise + REACH.hold + REACH.fall) {
        reach(c, t + 1000 + rand.next() * 2000);
        s = t - (reachAt[c] as number);
      }
      H[c] =
        s < 0
          ? 0
          : s < REACH.rise
            ? s / REACH.rise
            : s < REACH.rise + REACH.hold
              ? 1
              : (REACH.rise + REACH.hold + REACH.fall - s) / REACH.fall;
      if ((H[c] as number) > 0) held++;
    }
    for (const weight of body) weight.touch();
    for (const weight of armRot) weight.touch();
    ik.touch();
  }

  function step(f: number): void {
    last = f;
    const t = f * FRAME_MS;
    drive(t);
    m.sync(t);
    fresh = false;
  }

  const phaseOf = (b: Bone, k: number, t: number) => {
    const ms = (CLIPS[k] as (typeof CLIPS)[number]).ms;
    return ((((t + ms - (offsets[k]?.[b.char] as number)) / ms) % 1) + 1) % 1;
  };

  /** The members of a bone's `rot` role, in cue order, as the frame at `t` weighs them. */
  function members(b: Bone, t: number): Member[] {
    const h = isArm(b.bone) ? (H[b.char] as number) : 0;
    const out: Member[] = CLIPS.map((_, k) => ({
      q: sample(tracks[k]?.[b.bone] as Track, phaseOf(b, k, t)),
      w: (W[b.char * CLIPS.length + k] as number) * (1 - h),
    }));
    if (isArm(b.bone))
      out.push({ q: ikRot[b.char * ARM.length + b.bone - (ARM[0] as number)] as number[], w: h });
    return out;
  }

  /** A bone's `pos` as its role blends the clips, its height handed to the IK hold by `H`. */
  function wantPos(b: Bone, t: number): number[] {
    const p = posBlend(
      CLIPS.map((_, k) => ({
        p: samplePos(tracks[k]?.[b.bone] as Track, phaseOf(b, k, t)),
        w: W[b.char * CLIPS.length + k] as number,
      })),
    );
    const h = H[b.char] as number;
    if (isArm(b.bone) && h > 0) {
      const y = ikY[b.char * ARM.length + b.bone - (ARM[0] as number)] as number;
      p[1] = (p[1] as number) + (y - (p[1] as number)) * h;
    }
    return p;
  }

  function checkpoint(f: number): void {
    // The panel can hold or rebase clip time. Headless playback checks the host clock too.
    const t = browser ? m.now : f * FRAME_MS;
    checked++;
    for (const b of bones) {
      const want = wantPos(b, t);
      const got = pos.subarray(b.i * 3, b.i * 3 + 3);
      const off = offset(got, want);
      posWorst = Math.max(posWorst, off);
      if (off <= POS_TOL) continue;
      if (++posFails > MAX_FAILS) continue;
      found.push({
        kind: 'fail',
        at: f,
        what: `character ${b.char} bone ${b.bone}: pos reads [${got.join(', ')}]; its role's blend of the clips, with the IK height held, makes [${want.join(', ')}]`,
      });
    }
    for (const b of bones) {
      const ms = members(b, t);
      if (ms.filter((x, k) => k < CLIPS.length && x.w > 0).length === CLIPS.length) threeWay++;
      const want = roleBlend(ms);
      const got = rot.subarray(b.i * 4, b.i * 4 + 4);
      meanWorst = Math.max(meanWorst, angle(got, meanBlend(ms)));
      const off = angle(got, want);
      rotWorst = Math.max(rotWorst, off);
      if (off <= TOL) continue;
      if (++fails > MAX_FAILS) continue;
      const difference = Number.isFinite(off) ? `${off} rad off` : 'not a unit quaternion';
      found.push({
        kind: 'fail',
        at: f,
        what: `character ${b.char} bone ${b.bone}: rot reads [${got.join(', ')}], ${difference}; its role's members (${ms.map((x) => x.w.toFixed(4)).join(', ')}) blended as role.mdx says make [${want.join(', ')}]`,
      });
    }
  }

  const rot = new Float64Array(n * 4);
  const pos = new Float64Array(n * 3);
  /** Whether `rot` and `pos` hold the frame last stepped. */
  let fresh = false;
  function pulled(): void {
    m.pull(bones, { rot, pos });
    fresh = true;
  }

  function reportOmitted(count: number, column: 'rot' | 'pos'): void {
    if (count > MAX_FAILS)
      found.push({
        kind: 'fail',
        what: `${count - MAX_FAILS} more ${column} readings are off their role's blend (one bone at one checkpoint per reading)`,
      });
  }

  /** Plays on through the last checkpoints, then sums up the findings past the cap. */
  function finish(): void {
    for (let k = 0; k < CHECKS; k++) {
      const gap = 1 + pick.int(12);
      for (let g = 0; g < gap; g++) step(last + 1);
      pulled();
      checkpoint(last);
    }
    reportOmitted(fails, 'rot');
    reportOmitted(posFails, 'pos');
  }

  const scenario: Scenario = {
    name: 'rig',
    frameMs: FRAME_MS,
    width: n * 7,
    step,
    read: (out) => {
      pulled();
      out.set(rot, 0);
      out.set(pos, n * 4);
    },
    verify: (f) => {
      if (during.has(f)) {
        checkedDuring++;
        checkpoint(f);
      }
    },
    stats: () => ({
      voices: m.voices().length,
      held,
      threeWay,
      checked,
      checkedDuring,
      meanWorst,
      rotWorst,
      posWorst,
    }),
    check: () => {
      if (!finalized) {
        finalized = true;
        finish();
      }
      return found.slice();
    },
    draw: (ctx, w, h) => {
      if (!fresh) pulled();
      draw(ctx, w, h, chars, pos);
    },
    close: () => m.close(),
  };
  return scenario;
};
