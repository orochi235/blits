import type { Channel } from '../../types.js';
import { clearAbsent, overwrite, owned } from '../fold/blank.js';
import type { Subject } from '../subject/subject.js';
import type { Mixer } from './mixer.js';
import { eachBall } from './signals/around.js';
import { reading } from './signals/reading.js';
import { heard } from './signals/signals.js';

/**
 * Each subject's last probed pose on a gridded mix, kept while nothing a probe reads has changed:
 * on a frame the grid holds the mix does not move, and a probe off the lanes hands back a copy
 * instead of folding again. Lanes keep their own last fill; this covers the general path.
 */
/** Numbers every mix's epochs apart, so a record never takes another mix's epoch for its own. */
const presentUndefined = Symbol('present undefined');

export function keepValue(
  channel: Channel<unknown>,
  pose: Record<string, unknown>,
  key: string,
): unknown {
  return encodeValue(channel, pose, key, pose[key]);
}

function encodeValue(
  channel: Channel<unknown>,
  pose: Record<string, unknown>,
  key: string,
  value: unknown,
): unknown {
  if (value !== undefined) return owned(channel, value);
  return Object.hasOwn(pose, key) ? presentUndefined : undefined;
}

let epochs = 0;

export class HeldPoses {
  private epoch = -1;
  private frame = Number.NaN;
  private version = -1;
  private relinks = -1;
  private stirs = -1;
  private inputs = -1;
  private fields = -1;
  private moved = -1;
  private keepsVersion = -1;
  private keepsStirs = -1;
  private keeps = false;

  /** The pose kept on chain head `head` in `epoch`; undefined where there is none. */
  at(head: Subject<unknown>, epoch: number): unknown[] | undefined {
    return head.heldEpoch === epoch ? (head.held as unknown[]) : undefined;
  }

  /**
   * Keeps a copy of `pose`, probed for the subject whose chain begins at `head` in `epoch`, where
   * every voice allows it and the fold itself moved nothing the epoch reads.
   */
  hold<I, O>(
    mix: Mixer<I, O>,
    head: Subject<unknown>,
    pose: Record<string, unknown>,
    epoch: number,
  ): void {
    if (this.epochOf(mix) !== epoch || !this.keepable(mix)) return;
    // By channel index, each array kept in place from one hold to the next.
    let kept = head.held;
    if (kept === null) {
      kept = new Array(mix.names.length).fill(undefined);
      head.held = kept;
    }
    const names = mix.names;
    for (let i = 0; i < names.length; i++) {
      const key = names[i] as string;
      const v = pose[key];
      const was = kept[i];
      if (
        mix.reuses[i] &&
        Array.isArray(v) &&
        Array.isArray(was) &&
        was.length === v.length &&
        overwrite(was, v, v.length)
      )
        continue;
      const channel = mix.channels[i] as Channel<unknown>;
      kept[i] = encodeValue(channel, pose, key, v);
    }
    head.heldEpoch = epoch;
  }

  /**
   * The epoch kept poses are good for: moved by a new frame (a move, `touch` or `standStill`), a new
   * version or relink, a stir, a reported input change, a host field change, or a motion's retarget.
   */
  epochOf<I, O>(mix: Mixer<I, O>): number {
    if (
      mix.frame !== this.frame ||
      mix.version !== this.version ||
      mix.relinks !== this.relinks ||
      mix.stirs !== this.stirs ||
      reading.inputs !== this.inputs ||
      mix.fieldRevision !== this.fields ||
      reading.moved !== this.moved
    ) {
      this.epoch = ++epochs;
      this.frame = mix.frame;
      this.version = mix.version;
      this.relinks = mix.relinks;
      this.stirs = mix.stirs;
      this.inputs = reading.inputs;
      this.fields = mix.fieldRevision;
      this.moved = reading.moved;
    }
    return this.epoch;
  }

  /**
   * Whether no voice reads anything that can change between two probes without moving the epoch:
   * an input signal that does not report its changes, one history records per probe, or an
   * `around` ball the host moves in place.
   */
  private keepable<I, O>(mix: Mixer<I, O>): boolean {
    if (mix.version === this.keepsVersion && mix.stirs === this.keepsStirs) return this.keeps;
    this.keepsVersion = mix.version;
    this.keepsStirs = mix.stirs;
    const recorded = mix.opts.history?.inputs === true;
    this.keeps = mix.cued.every((voice) => {
      const w = voice.spec.weight;
      if (typeof w !== 'function') return true;
      if (w.input && (recorded || !heard(w))) return false;
      let ball = false;
      eachBall(w, () => {
        ball = true;
      });
      return !ball;
    });
    return this.keeps;
  }
}

/**
 * Writes kept pose `kept` into `out` as a fold would: an array the host's pose holds alone is
 * written in place, any other value copied, and absent ones cleared.
 */
export function copyHeld<I, O>(mix: Mixer<I, O>, kept: unknown[], out: O): O {
  const pose = out as Record<string, unknown>;
  const names = mix.names;
  for (let i = 0; i < names.length; i++) {
    const key = names[i] as string;
    const v = kept[i];
    if (v === presentUndefined) {
      pose[key] = undefined;
      continue;
    }
    if (v !== undefined) {
      const held = mix.reuses[i] ? pose[key] : undefined;
      if (
        !(
          mix.exclusive(pose, key, held) &&
          held.length === (v as unknown[]).length &&
          overwrite(held, v as unknown[], held.length)
        )
      ) {
        const channel = mix.channels[i] as Channel<unknown>;
        pose[key] = owned(channel, v);
      }
      continue;
    }
    if (key in pose) clearAbsent(pose, key);
  }
  return out;
}
