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
 * Delivers one mix's frames in order when a watcher itself advances and reads the mix. A mix has the
 * same one however its watchers come and go, as a watcher may replace the last of them mid-delivery.
 */
export class FrameDelivery {
  private sending = false;
  /** The visit last handed over, which no later read of that frame reopens. */
  handed = Number.NaN;
  private backlog: {
    frame: Frame;
    active: ReadonlyMap<object, Watcher>;
    queued: [object, Watcher][];
  }[] = [];

  /** A mix is watched again: only a frame being handed over now stays closed to its new watchers. */
  watchedAgain(): void {
    if (!this.sending) this.handed = Number.NaN;
  }

  send(frame: Frame, watchers: ReadonlyMap<object, Watcher>): void {
    this.backlog.push({ frame, active: watchers, queued: [...watchers] });
    if (this.sending) return;
    this.sending = true;
    try {
      for (let next = this.backlog.shift(); next !== undefined; next = this.backlog.shift()) {
        const { frame, active, queued } = next;
        for (const [i, [id, fn]] of queued.entries())
          try {
            if (active.has(id)) fn(i + 1 === queued.length ? frame : copyFrame(frame));
          } catch (err) {
            throwLater(err);
          }
      }
    } finally {
      this.sending = false;
    }
  }
}
