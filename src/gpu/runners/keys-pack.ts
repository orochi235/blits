import { ownChannel } from '../../engine/fold/channels.js';
import type { Patch } from '../../types.js';
import { asColor } from '../../values/color/blend-modes.js';
import { GRAY, lchPair } from '../../values/color/lch.js';
import { CURVE_WIDTH, CURVES } from '../../values/motion/easing/easing.js';
import { builtOf } from '../../values/motion/patch.js';
import { type ChannelLookup, gpuCurve, type Packed } from '../runner.js';
import { angleStop, heldAngleStrays, keyArc } from '../turns.js';
import { type ChannelCode, codeFor } from '../wgsl/channels.js';
import { keyClock, phaseOf } from './key-clock.js';
import { keysRunner, widthOf } from './keys.js';

/** A stop's value as `width` numbers, or undefined where the GPU cannot read it. */
export function numbersOf(
  value: unknown,
  width: number,
  oneAxisVector = false,
): ArrayLike<number> | undefined {
  if (width === 1 && !oneAxisVector) return typeof value === 'number' ? [value] : undefined;
  if (!Array.isArray(value) && !ArrayBuffer.isView(value)) return undefined;
  const list = value as ArrayLike<unknown>;
  if (list.length !== width) return undefined;
  for (let i = 0; i < width; i++) if (typeof list[i] !== 'number') return undefined;
  return list as ArrayLike<number>;
}

/** A stop's `value` as the numbers a channel of `code` interpolates, or undefined where it has none. */
export function stopOf(
  value: unknown,
  code: ChannelCode,
  width: number,
): ArrayLike<number> | undefined {
  let v = value;
  if (code.blend !== undefined && Array.isArray(v)) {
    if (code.blend === 'free' && v.length !== 4) v = asColor(v);
    else if (code.blend === 'stack' && (v.length === 4 || v.length === 5)) v = asColor(v);
  }
  return numbersOf(v, width, code.oneAxisVector);
}

/** A stop from `stopOf` as the color its hue is read from: a free blend's folded pose is not one yet. */
export function hueStop(stop: ArrayLike<number>, code: ChannelCode): ArrayLike<number> {
  return code.keyHue === 'free' ? asColor(Array.from(stop)) : stop;
}

/** Match constructor-supplied lerps across otherwise distinct kit instances. */
function sameLerp(
  patch: Patch<unknown, Record<string, unknown>, unknown>,
  track: string,
  source: ChannelCode['source'],
  code: ChannelCode,
): boolean {
  if (!code.stockLerp) return false;
  if (source === undefined || source === code.source) return true;
  const channel = ownChannel(patch.kit, track);
  if (channel === undefined) return false;
  const authored = codeFor(channel);
  return (
    authored !== undefined &&
    !('why' in authored) &&
    authored.stockLerp === true &&
    authored.source === source &&
    widthOf(authored) === widthOf(code) &&
    authored.lerp === code.lerp &&
    authored.lerpAll === code.lerpAll &&
    authored.keyHue === code.keyHue &&
    authored.keyTurn === code.keyTurn
  );
}

/**
 * A `keys` patch's runner and numbers in channel order. Each track gives its phase floor and
 * stop count, then each stop's voice phase, easing and value.
 */
export function keysPack(patch: object, channels: ChannelLookup): Packed | undefined {
  const p = patch as Patch<unknown, Record<string, unknown>, unknown>;
  if (p.form !== 'keys' || p.keys === undefined) return undefined;
  const built = builtOf(p);
  if (!Number.isFinite(Math.fround(built.duration))) return { why: 'its duration exceeds f32' };
  const values: number[] = [];
  const codes: ChannelCode[] = [];
  // A curve whose numbers outrun its slot, by where its head sits: the rest goes after every track.
  const tails: [head: number, slot: number, rest: readonly number[]][] = [];
  const tracks = [...built.tracks].sort((a, b) =>
    a.channel < b.channel ? -1 : a.channel > b.channel ? 1 : 0,
  );
  for (const track of tracks) {
    if (track.path !== null) return { why: `${track.channel} travels a path` };
    const code = channels.get(track.channel);
    if (code === undefined || (code.lerp === undefined && code.lerpAll === undefined))
      return { why: `the GPU cannot interpolate ${track.channel}` };
    if (!sameLerp(p, track.channel, track.lerp, code))
      return { why: `${track.channel} interpolates by its own lerp` };
    if (track.all.length === 0) return { why: `${track.channel} has no stops` };
    if (Math.fround(track.all.length) !== track.all.length)
      return { why: 'its stop count does not fit exactly in f32' };
    if (!Number.isFinite(Math.fround(track.delay))) return { why: 'its track delay exceeds f32' };
    const width = widthOf(code);
    const { duration } = built;
    const at = (p: number) => phaseOf(p, track.delay, duration);
    const snap = duration !== 0 && track.delay >= duration;
    const floor = at(0);
    if (!snap && Math.fround(floor) >= 1)
      return { why: 'its track delay rounds to the full duration' };
    values.push(snap ? 1 : floor, track.all.length);
    let previous: number[] | undefined;
    const pair = code.keyHue === undefined ? undefined : new Float64Array(8);
    let prior: ArrayLike<number> | undefined;
    let angles: number[] | undefined;
    let phase = -Infinity;
    for (const [k, pt] of track.all.entries()) {
      // The first stop's easing shapes no segment, so the GPU never reads it.
      const curve = gpuCurve(k === 0 ? undefined : pt.ease);
      if ('why' in curve) return curve;
      const v = stopOf(pt.value, code, width);
      if (v === undefined) return { why: 'a stop holds a value the GPU cannot read' };
      const next = at(pt.at);
      const packed = Math.fround(next);
      if (!Number.isFinite(packed)) return { why: 'a stop phase exceeds f32' };
      if (k > 0 && packed === Math.fround(phase) && pt.at !== track.all[k - 1]?.at)
        return { why: 'distinct stop phases round to the same f32' };
      const stop = Array.from(v);
      if (stop.some((x) => !Number.isFinite(Math.fround(x))))
        return { why: 'a stop holds a value outside the finite f32 range' };
      const turn = code.keyTurn;
      const timed =
        previous === undefined ? curve : keyClock(curve, phase, next, previous, stop, turn);
      if ('why' in timed) return timed;
      previous = stop;
      phase = next;
      values.push(packed);
      const steps = timed[0] === CURVES.steps;
      if (timed.length > CURVE_WIDTH)
        tails.push([values.length, steps ? 4 : 1, timed.slice(CURVE_WIDTH)]);
      for (let i = 0; i < CURVE_WIDTH; i++) values.push(timed[i] as number);
      if (turn === undefined) for (const x of stop) values.push(x);
      else {
        for (const x of stop) values.push(angleStop(x, turn));
        for (let i = 0; i < width; i++) {
          const x = stop[i] as number;
          const prev = angles?.[i] ?? x;
          const arc = keyArc(prev, x, turn);
          if (angles !== undefined && heldAngleStrays(prev, x, turn, arc, curve))
            return { why: 'a held angle crosses a different half-turn cut in f32' };
          if (!arc.every((offset) => Number.isFinite(Math.fround(offset))))
            return { why: 'an angle segment offset exceeds f32' };
          values.push(...arc);
        }
        angles = stop;
      }
      if (pair !== undefined) {
        const current = hueStop(stop, code);
        if (prior !== undefined) lchPair(prior, 0, current, 0, pair);
        const sense = Math.sign((pair[6] as number) - (pair[2] as number));
        const gray = Number((pair[1] as number) < GRAY) + 2 * Number((pair[5] as number) < GRAY);
        values.push(4 * gray + sense);
        prior = current;
      }
    }
    codes.push(code);
  }
  for (const [head, slot, rest] of tails) {
    const offset = values.length - head;
    if (Math.fround(offset) !== offset)
      return { why: 'a curve offset does not fit exactly in f32' };
    values[head + slot] = offset;
    for (const value of rest) values.push(value);
  }
  return {
    runner: keysRunner(
      channels,
      tracks.map((t) => t.channel),
      codes,
    ),
    values: Float32Array.from(values),
  };
}
