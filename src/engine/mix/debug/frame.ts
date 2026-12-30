import { Ambient } from '../../../nest.js';
import type { Sent, WatchedFrame } from '../../../types.js';
import { throwLater } from '../../time/transport/ticker.js';
import { clonePose } from './clone.js';

/** Copies the frame's records while retaining the subjects, handles, and event payloads they name. */
export function copyFrame<I, O>(frame: WatchedFrame<I, O>): WatchedFrame<I, O> {
  return {
    ...frame,
    probed: frame.probed.map((p) => ({ ...p, pose: copyPose(p.pose) })),
    pulled: frame.pulled.map(({ subjects, columns, axes, arrays, ...rest }) => ({
      ...rest,
      subjects: subjects.slice(),
      ...(axes === undefined ? {} : { axes: { ...axes } }),
      ...(arrays === undefined ? {} : { arrays: { ...arrays } }),
      columns: Object.fromEntries(
        Object.entries(columns).map(([key, column]) => [key, column?.slice()]),
      ),
    })),
    sent: frame.sent.map(copySent),
    voices: frame.voices.slice(),
    ...(frame.observed === undefined
      ? {}
      : {
          observed: new Map(
            [...frame.observed].map(([subject, sample]) => [
              subject,
              {
                sampled: sample.sampled,
                weights: { ...sample.weights },
                ...(sample.pose === undefined ? {} : { pose: copyPose(sample.pose) }),
              },
            ]),
          ),
        }),
  };
}

export function copySent<I, O>(entry: Sent<I, O>): Sent<I, O> {
  return { ...entry, tags: entry.tags.slice() };
}

export function copyPose<T>(pose: T): T {
  try {
    return clonePose(pose);
  } catch {
    return {} as T;
  }
}

type Frame = WatchedFrame<unknown, unknown>;
type Watcher = (frame: Frame) => void;

/**
 * Who began a frame: the host, a watcher handed one of the host's, or a watcher handed one a watcher
 * began.
 */
export type Begun = 'host' | 'watcher' | 'echo';

/** Origin of the frame received by the current callback, even across transports. */
const sending = new Ambient<Begun | null>(null);

interface Queued {
  frame: Frame;
  begun: Begun;
  active: ReadonlyMap<object, Watcher>;
  queued: [object, Watcher][];
}

/**
 * Delivers one mix's frames in order when a watcher itself advances and reads the mix. A mix has the
 * same one however its watchers come and go, as a watcher may replace the last of them mid-delivery.
 */
export class FrameDelivery {
  /** The visit last handed over, which no later read of that frame reopens. */
  handed = Number.NaN;
  private backlog: Queued[] = [];

  /** Who begins a frame read now. */
  get begins(): Begun {
    return sending.now === null ? 'host' : sending.now === 'host' ? 'watcher' : 'echo';
  }

  /** Whether frames wait for the next `drain`. */
  get waiting(): boolean {
    return this.backlog.length > 0;
  }

  /**
   * Has `frame` wait for the next `drain`. Of the echoes only the newest waits, or a watcher that
   * begins two frames each time it is handed one would have twice as many waiting after each move.
   */
  queue(frame: Frame, begun: Begun, watchers: ReadonlyMap<object, Watcher>): void {
    if (begun === 'echo') this.backlog = this.backlog.filter((q) => q.begun !== 'echo');
    this.backlog.push({ frame, begun, active: watchers, queued: [...watchers] });
  }

  /** Lets go of the frames waiting for watchers that have all stopped. */
  forget(): void {
    this.backlog = this.backlog.filter((q) => q.active.size > 0);
  }

  /**
   * Hands over the frames waiting as it is called, oldest first. What a watcher completes meanwhile
   * waits for the next, or one that syncs and reads each time would never let it end.
   */
  take(): Queued[] {
    const now = this.backlog;
    this.backlog = [];
    return now;
  }

  deliver(now: readonly Queued[]): void {
    const outer = sending.now;
    try {
      for (const { frame, begun, active, queued } of now) {
        sending.now = begun;
        for (const [i, [id, fn]] of queued.entries())
          try {
            if (active.has(id)) fn(i + 1 === queued.length ? frame : copyFrame(frame));
          } catch (err) {
            throwLater(err);
          }
      }
    } finally {
      sending.now = outer;
    }
  }
}
