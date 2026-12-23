import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { same } from './host-equal.js';
import { GONE, isObjectSubject, type Key, lifeData, objectPage } from './page-records.js';
import { pageOut } from './paging.js';
import { Store } from './seek/store.js';

/** Distinguishes a scoped host record from a mix-wide one, even for the unit subject. */
export const SUBJECT_HOST = 0;

export type HostFields = Record<string, unknown>;
type SubjectFields = { snapshots?: readonly HostFields[]; dirty: boolean };
type HostPage = { snapshots: readonly HostFields[]; objectSubject: boolean };

export interface HostTouchFrame<I> {
  at: number;
  seq: number;
  subjects: Store<I, SubjectFields>;
  pages: Map<Key, HostPage> | null;
}

export function touchHost<I, O>(mix: Mixer<I, O>, subjects: [subject?: I]): void {
  if (!mix.keepsInputs || mix.projecting) return;
  const seq = mix.transport.seq;
  if (subjects.length === 0) {
    mix.hostTouched = true;
    return;
  }
  const subject = subjects[0] as I;
  let frame = mix.hostTouches.get(seq);
  if (frame === undefined) {
    frame = {
      at: mix.sampled,
      seq,
      subjects: new Store(),
      pages: mix.keys === null ? null : new Map(),
    };
    mix.hostTouches.set(seq, frame);
  }
  frame.subjects.set(subject, { snapshots: frame.subjects.get(subject)?.snapshots, dirty: true });
}

export function recordHostTouch<I, O>(mix: Mixer<I, O>, subject: I, read: () => HostFields): void {
  const frame = mix.hostTouches.get(mix.transport.seq);
  const touched = frame?.subjects.get(subject);
  if (frame === undefined || touched === undefined || !touched.dirty) return;
  // The key first: a host's `keyOf` that throws leaves the touch waiting, so the next probe asks again.
  const key = frame.pages === null ? undefined : mix.keys?.key(subject);
  const fields = read();
  const snapshots = [...(touched.snapshots ?? []).filter((was) => !same(was, fields)), fields];
  touched.snapshots = snapshots;
  touched.dirty = false;
  frame.pages?.set(key, { snapshots, objectSubject: isObjectSubject(subject) });
}

export function pruneHostTouches<I, O>(mix: Mixer<I, O>, reach: number): void {
  if (mix.hostTouches.size === 0) return;
  const frames = mix.transport.frames;
  for (const [seq, frame] of mix.hostTouches) {
    if (seq === mix.transport.seq || (!(frame.at < reach) && frames.numbered(seq) !== undefined))
      continue;
    if (frame.pages !== null)
      for (const [key, { snapshots, objectSubject }] of frame.pages)
        pageOut(
          mix,
          'host',
          SUBJECT_HOST,
          key,
          [frame],
          () => snapshots,
          reach,
          1,
          undefined,
          objectSubject,
        );
    mix.hostTouches.delete(seq);
  }
}

export function readHostTouches<I, O>(
  mix: Mixer<I, O>,
  seq: number,
): Store<I, SubjectFields> | undefined {
  return mix.hostTouches.get(seq)?.subjects;
}

export function restoreHostTouch(mix: Mixer<unknown, unknown>, record: Paged): void {
  const objectSubject = objectPage(record);
  const subject = mix.keys?.subject(record.subject, objectSubject);
  if (subject === GONE) return;
  let frame = mix.hostTouches.get(record.seq);
  if (frame === undefined) {
    frame = {
      at: record.at,
      seq: record.seq,
      subjects: new Store(),
      pages: mix.keys === null ? null : new Map(),
    };
    mix.hostTouches.set(record.seq, frame);
  }
  const live = frame.subjects.get(subject);
  if (live?.snapshots !== undefined) return;
  const data = lifeData(record).data as HostFields | HostFields[];
  const snapshots = Array.isArray(data) ? data : [data];
  frame.subjects.set(subject, { snapshots, dirty: live?.dirty ?? false });
  frame.pages?.set(record.subject, { snapshots, objectSubject });
}
