import { Ambient } from '../../nest.js';
import type { Channel } from '../../types.js';
import { same } from '../history/host-equal.js';
import { hasArrayFields } from '../mix/debug/clone.js';
import { clearAbsent, owned } from './blank.js';

// V8 reads a local const as a constant, where it reads an import from its module on every call.
const own = owned;

/**
 * The original and saved value of each borrowed field. A merge can use the original identity
 * while its contents still match the saved value. Nested folds start their own entries at `from`.
 */
const lentKeys: string[] = [];
const lentValues: unknown[] = [];
const lentCopies: unknown[] = [];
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
      if (pose[key] === lentValues[i]) pose[key] = lentCopies[i];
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
    lentValues.length = start;
    lentCopies.length = start;
    from.now = outer;
  }
}

/** Whether a merge can borrow this value’s identity while the pose keeps its own copy. */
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
 * What a fold puts in its pose for `value`. Keep an owned copy before any patch or channel can
 * reuse its scratch value, and retain record identity for a subsequent merge on the same key.
 */
export function take(channel: Channel<unknown>, key: string, value: unknown): unknown {
  if ((typeof value !== 'object' && typeof value !== 'function') || value === null) return value;
  if (!lendable(value)) return own(channel, value);
  return lend(channel, key, value, lentIndex(key));
}

function lentIndex(key: string): number {
  for (let i = from.now; i < lentKeys.length; i++) if (lentKeys[i] === key) return i;
  return -1;
}

function lend(channel: Channel<unknown>, key: string, value: unknown, index: number): unknown {
  const saved = own(channel, value);
  const at = index === -1 ? lentKeys.length : index;
  lentKeys[at] = key;
  lentValues[at] = value;
  lentCopies[at] = saved;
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
  const index = lendable(acc) ? lentIndex(key) : -1;
  const borrowed = index >= 0 && lentValues[index] === acc;
  const saved = borrowed ? lentCopies[index] : acc;
  const into = borrowed && acc !== saved && !same(acc, saved) ? saved : acc;
  const r = channel.merge(into, b);
  if (r === into) {
    if (!borrowed) return r;
    if (into !== saved) return lend(channel, key, r, index);
    lentValues[index] = saved;
    return saved;
  }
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
