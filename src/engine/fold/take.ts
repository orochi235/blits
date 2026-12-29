import { Ambient } from '../../nest.js';
import type { Channel } from '../../types.js';
import { hasArrayFields } from '../mix/debug/clone.js';
import { clearAbsent, owned } from './blank.js';

// V8 reads a local const as a constant, where it reads an import from its module on every call.
const own = owned;

/**
 * The pose keys, each beside its channel, whose value is a patch's or a channel's own object: a
 * merge is handed the objects contributed, so one it knows by identity is copied only as the fold
 * ends. A patch can fold again inside a fold, so the running fold's begin at `from`.
 */
const lentKeys: string[] = [];
const lentChannels: Channel<unknown>[] = [];
const from = new Ambient(0);

/** Begins a fold that may lend its pose objects, and gives what `closeLent` ends it with. */
export function openLent(): number {
  return from.enter(lentKeys.length);
}

/** Copies each object lent since `openLent`, for `pose` to own; one that cannot be copied is cleared. */
export function closeLent(pose: Record<string, unknown>, outer: number): void {
  const start = from.now;
  if (lentKeys.length === start) {
    from.now = outer;
    return;
  }
  let i = start;
  try {
    for (; i < lentKeys.length; i++) {
      const key = lentKeys[i] as string;
      if (lendable(pose[key])) pose[key] = own(lentChannels[i] as Channel<unknown>, pose[key]);
    }
  } catch (error) {
    for (; i < lentKeys.length; i++) {
      const key = lentKeys[i] as string;
      try {
        clearAbsent(pose, key);
      } catch {
        try {
          pose[key] = undefined;
        } catch {}
      }
    }
    throw error;
  } finally {
    lentKeys.length = start;
    lentChannels.length = start;
    from.now = outer;
  }
}

/** Whether a value waits for the fold to end before it is copied: an object that is no array or view. */
function lendable(value: unknown): boolean {
  if (typeof value === 'function') return true;
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !ArrayBuffer.isView(value)
  );
}

/**
 * What a fold puts in its pose for `value`, which a patch or a channel may hold: an array or a view
 * copied now, as a patch may write its next contribution into the same one, and any other object
 * lent until the fold ends.
 */
export function take(channel: Channel<unknown>, key: string, value: unknown): unknown {
  if ((typeof value !== 'object' && typeof value !== 'function') || value === null) return value;
  if (!lendable(value)) return own(channel, value);
  for (let i = from.now; i < lentKeys.length; i++) if (lentKeys[i] === key) return value;
  lentKeys.push(key);
  lentChannels.push(channel);
  return value;
}

/**
 * The pose's next value for a channel with no rest: its first contribution, then each one merged.
 * Called between `openLent` and `closeLent`, as `merged` is.
 */
export function contributed(
  channel: Channel<unknown>,
  key: string,
  acc: unknown,
  value: unknown,
): unknown {
  return acc === undefined ? take(channel, key, value) : merged(channel, key, acc, value);
}

/**
 * `acc`, the pose's value so far, with `b` merged in. An array a pure merge returns may belong to
 * the patch or the channel, so it is copied: into `acc` where the fold made that itself, and by the
 * channel's `copy` where it has one, whose arrays may be frozen or known by identity.
 */
export function merged(channel: Channel<unknown>, key: string, acc: unknown, b: unknown): unknown {
  const r = channel.merge(acc, b);
  if (r === acc) return r;
  if (
    r !== b ||
    channel.copy !== undefined ||
    !Array.isArray(r) ||
    !Array.isArray(acc) ||
    acc.length !== r.length ||
    hasArrayFields(r) ||
    hasArrayFields(acc) ||
    r.some((item) => typeof item === 'object' && item !== null)
  )
    return take(channel, key, r);
  for (let i = 0; i < r.length; i++) acc[i] = r[i];
  return acc;
}
