import { curveData } from '../../values/motion/easing/easing.js';
import { BOUND, COAST, EASED, OVER, REFLECT, SPEED } from '../../values/motion/laws/closed.js';
import { motionOf } from '../../values/motion/motion.js';
import { SECOND } from '../anchors.js';
import { BOUND_AXES, runWidth } from '../run-row.js';
import {
  type ChannelLookup,
  cachedRunner,
  EASING_FUNCTION,
  type Packed,
  type Runner,
} from '../runner.js';
import { closedWgsl, FORMS } from '../wgsl/closed.js';
import { widthOf } from './keys.js';

/**
 * One runner per law form, axis count, channel written and count of numbers, since the kernel
 * names its output and reads the voice's time against the second anchor from its last number.
 */
function motionRunner(
  channels: ChannelLookup,
  form: number,
  axes: number,
  writes: string,
  last: number,
): Runner {
  return cachedRunner(channels, `motion:${form}:${axes}:${writes}:${last}`, () => {
    const c = closedWgsl(form, axes);
    return {
      helpers: c.helpers,
      wgsl: [
        'let k = base;',
        'let r = sub;',
        `let t = select(values[k], values[k + ${last}u], (u32(persub[r + 1u]) & ${SECOND}u) != 0u) - lag;`,
        `var x: array<f32, ${axes}>;`,
        c.body,
        `out.${writes} = ${axes === 1 ? 'x[0]' : 'x'};`,
      ].join(' '),
      writes: [writes],
      fields: [],
      stride: runWidth(axes),
      relativeLag: true,
    };
  });
}

/**
 * A `tween`, `spring` or `glide` patch's runner and numbers: a placeholder for the voice's time,
 * then the law's settle and constants, then a tween's curve, then a placeholder for its time
 * against a `Mirror`'s second anchor. Each subject's run is its own, which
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
  const form = law[0] as number;
  if (form === REFLECT) return { why: 'its bounds reflect a coast, which the GPU does not' };
  if (form === COAST && law[3] === SPEED)
    return { why: "it coasts to a stop once slow (settleOn: 'speed'), which the GPU does not" };
  if (!FORMS.has(form)) return { why: `the GPU has no WGSL for its law ${form}` };
  if (form === BOUND && axes > BOUND_AXES)
    return {
      why: `it glides inside bounds on ${axes} axes, and the GPU carries the branches of ${BOUND_AXES} at most`,
    };
  if (form === OVER && Math.fround(law[2] as number) === Math.fround(law[3] as number))
    return { why: 'its overdamped roots round to the same f32' };
  let curve: readonly number[] = [];
  if (form === EASED) {
    const data = curveData(motions.ease);
    if (data === undefined) return { why: EASING_FUNCTION };
    curve = data;
  }
  const values = Float32Array.from([0, ...Array.from(law).slice(1), ...curve, 0]);
  return {
    runner: motionRunner(channels, form, axes, name, values.length - 1),
    values,
    perSubject: { motions },
  };
}
