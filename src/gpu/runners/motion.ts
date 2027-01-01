import type { Coverage } from '../../values/color/coverage.js';
import { CURVES } from '../../values/motion/easing/easing.js';
import { BOUND, COAST, EASED, OVER, SPEED } from '../../values/motion/laws/closed.js';
import type { Form } from '../../values/motion/laws/forms.js';
import { motionOf } from '../../values/motion/motion.js';
import { SECOND, SECOND_LOW, SECOND_TIME, TIME_LOW } from '../anchors.js';
import { BOUND_AXES, runWidth } from '../run-row.js';
import { type ChannelLookup, cachedRunner, gpuCurve, type Packed, type Runner } from '../runner.js';
import { coverWgsl } from '../wgsl/channels.js';
import { lawOf, releaseLowAt } from '../wgsl/closed.js';
import { widthOf } from './keys.js';

/** Reads the split anchor and release times before evaluating a motion row. */
export function motionClock(form: Form, axes: number, turned = false): string[] {
  return [
    'let motion_flags = u32(persub[r + 1u]);',
    `let second = (motion_flags & ${SECOND}u) != 0u;`,
    `let t = select(values[k], values[k + ${SECOND_TIME}u], second);`,
    `let t_low = select(values[k + ${TIME_LOW}u], values[k + ${SECOND_LOW}u], second);`,
    `let from_release = blits_diff(vec2f(t, t_low), vec2f(persub[r], persub[r + ${releaseLowAt(form, axes, turned)}u]), motion_flags);`,
    'let elapsed = blits_diff(from_release, lag, motion_flags);',
  ];
}

/**
 * One runner per law form, axis count and channel written, with both anchor times at fixed offsets.
 */
function motionRunner(
  channels: ChannelLookup,
  form: Form,
  code: (axes: number, turn?: number) => { helpers: string[]; body: string },
  axes: number,
  writes: string,
  coverage: Coverage | undefined,
  turn: number | undefined,
): Runner {
  return cachedRunner(channels, `motion:${form}:${axes}:${writes}:${turn ?? 0}`, () => {
    const c = code(axes, turn);
    const covers = coverage?.axes === axes ? coverWgsl(coverage, axes) : undefined;
    return {
      helpers: [...c.helpers, ...(covers?.helpers ?? [])],
      wgsl: [
        'let k = blits_base;',
        'let r = blits_sub;',
        ...motionClock(form, axes, turn !== undefined),
        `var x: array<f32, ${axes}>;`,
        c.body,
        covers?.body ?? '',
        `out.${writes} = ${axes === 1 ? 'x[0]' : 'x'};`,
      ].join(' '),
      writes: [writes],
      fields: [],
      stride: runWidth(form, axes, turn !== undefined),
      motionLag: true,
    };
  });
}

/**
 * A `tween`, `spring` or `glide` patch's runner and numbers: a placeholder for the voice's time,
 * then the law's settle and constants, a placeholder for its time against a `Mirror`'s second
 * anchor, and a tween's curve. Each subject's run is its own, which
 * a `Mirror` keeps on the GPU and puts the voice's time in front of.
 */
export function motionPack(patch: object, channels: ChannelLookup): Packed | undefined {
  const motions = motionOf<unknown>(patch);
  if (motions === undefined) return undefined;
  const name = (patch as { writes: readonly string[] }).writes[0] as string;
  const code = channels.get(name);
  if (code === undefined) return { why: `it writes ${name}, whose rule the GPU has no WGSL for` };
  if (motions.space !== null)
    return { why: `its channel ${motions.space.is}, which the GPU does not` };
  const axes = widthOf(code);
  if (motions.n >= 0 && motions.n !== axes)
    return { why: `its subjects move on ${motions.n} axes, and ${name} takes ${axes}` };
  const law = motions.law();
  const form = law[0] as Form;
  const made = lawOf(form);
  if ('why' in made) return made;
  if (form === COAST && law[3] === SPEED)
    return { why: "it coasts to a stop once slow (settleOn: 'speed'), which the GPU does not" };
  if (form === BOUND && axes > BOUND_AXES)
    return {
      why: `it glides inside bounds on ${axes} axes, and the GPU carries the branches of ${BOUND_AXES} at most`,
    };
  if (form === OVER && Math.fround(law[2] as number) === Math.fround(law[3] as number))
    return { why: 'its overdamped roots round to the same f32' };
  let curve: readonly number[] = [];
  if (form === EASED) {
    const data = gpuCurve(motions.ease);
    if ('why' in data) return data;
    curve = data;
  }
  return {
    runner: motionRunner(
      channels,
      form,
      made.code,
      axes,
      name,
      code.coverage,
      form === EASED ? code.keyTurn : undefined,
    ),
    values: motionValues(law, curve),
    perSubject: { motions },
  };
}

/** The packed motion law, anchor clocks and any easing curve and point residuals. */
export function motionValues(law: ArrayLike<number>, curve: readonly number[]): Float32Array {
  const pointLows: number[] = [];
  if (curve[0] === CURVES.points) {
    const points = (curve[1] as number) + (curve[3] as number) * 65536;
    for (let i = 0; i < (curve[2] as number); i++) {
      const x = curve[points + 2 * i] as number;
      pointLows.push(x - Math.fround(x));
    }
  }
  return Float32Array.from([0, ...Array.from(law).slice(1), 0, 0, 0, ...curve, ...pointLows]);
}
