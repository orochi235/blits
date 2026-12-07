import type { WatchedFrame } from '../../../types.js';
import { clone } from './clone.js';

/** Copies the frame's records while retaining the subjects, handles, and event payloads they name. */
export function copyFrame<I, O>(frame: WatchedFrame<I, O>): WatchedFrame<I, O> {
  return {
    ...frame,
    probed: frame.probed.map(({ subject, pose }) => ({ subject, pose: copyPose(pose) })),
    pulled: frame.pulled.map(({ subjects, columns, axes }) => ({
      subjects: subjects.slice(),
      ...(axes === undefined ? {} : { axes: { ...axes } }),
      columns: Object.fromEntries(
        Object.entries(columns).map(([key, column]) => [key, column.slice()]),
      ),
    })),
    sent: frame.sent.map((entry) => ({ ...entry, tags: entry.tags.slice() })),
    voices: frame.voices.slice(),
  };
}

export function copyPose<T>(pose: T): T {
  try {
    return clone(pose);
  } catch {
    // Channel by channel, so one that cannot be copied is kept as is and the rest still copied,
    // and one that throws when read, which the host never read, is left out.
    const out: Record<string, unknown> = {};
    let keys: string[];
    try {
      keys = Object.keys(pose as object);
    } catch {
      return out as T;
    }
    for (const k of keys) {
      let v: unknown;
      try {
        v = (pose as Record<string, unknown>)[k];
      } catch {
        continue;
      }
      Object.defineProperty(out, k, {
        value: copyOr(v),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return out as T;
  }
}

function copyOr(v: unknown): unknown {
  try {
    return clone(v);
  } catch {
    return v;
  }
}
