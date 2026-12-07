import type { WatchedFrame } from '../../../types.js';
import { clonePose } from './clone.js';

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
    return clonePose(pose);
  } catch {
    return {} as T;
  }
}
