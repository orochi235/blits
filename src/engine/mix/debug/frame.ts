import type { Sent, WatchedFrame } from '../../../types.js';
import { throwLater } from '../../time/transport/ticker.js';
import { clonePose } from './clone.js';

/** Copies the frame's records while retaining the subjects, handles, and event payloads they name. */
export function copyFrame<I, O>(frame: WatchedFrame<I, O>): WatchedFrame<I, O> {
  return {
    ...frame,
    probed: frame.probed.map((p) => ({ ...p, pose: copyPose(p.pose) })),
    pulled: frame.pulled.map(({ subjects, columns, axes, ...rest }) => ({
      ...rest,
      subjects: subjects.slice(),
      ...(axes === undefined ? {} : { axes: { ...axes } }),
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

/** Delivers frames in order when a watcher itself advances and reads the mix. */
export class FrameDelivery {
  private active?: number;
  private backlog: {
    frame: Frame;
    active: ReadonlyMap<object, Watcher>;
    queued: [object, Watcher][];
  }[] = [];

  delivering(seq: number): boolean {
    return this.active === seq || this.backlog.some(({ frame }) => frame.seq === seq);
  }

  send(frame: Frame, watchers: ReadonlyMap<object, Watcher>): void {
    this.backlog.push({ frame, active: watchers, queued: [...watchers] });
    if (this.active !== undefined) return;
    try {
      for (let next = this.backlog.shift(); next !== undefined; next = this.backlog.shift()) {
        this.active = next.frame.seq;
        const { frame, active, queued } = next;
        for (const [i, [id, fn]] of queued.entries())
          try {
            if (active.has(id)) fn(i + 1 === queued.length ? frame : copyFrame(frame));
          } catch (err) {
            throwLater(err);
          }
      }
    } finally {
      delete this.active;
    }
  }
}
