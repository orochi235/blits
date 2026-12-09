import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { GONE, type Key, lifeData, objectPage } from './page-records.js';
import { pageOut } from './paging.js';
import { Store } from './seek/store.js';

/** Distinguishes a scoped host record from a mix-wide one, even for the unit subject. */
export const SUBJECT_HOST = 0;

export type HostFields = Record<string, unknown>;
type SubjectFields = { fields?: HostFields; dirty: boolean };

export interface HostTouchFrame<I> {
  at: number;
  seq: number;
  subjects: Store<I, SubjectFields>;
  pages: Map<Key, HostFields> | null;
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
      at: mix.now,
      seq,
      subjects: new Store(),
      pages: mix.keys === null ? null : new Map(),
    };
    mix.hostTouches.set(seq, frame);
  }
  frame.subjects.set(subject, { fields: frame.subjects.get(subject)?.fields, dirty: true });
}

export function recordHostTouch<I, O>(mix: Mixer<I, O>, subject: I, read: () => HostFields): void {
  const frame = mix.hostTouches.get(mix.transport.seq);
  const touched = frame?.subjects.get(subject);
  if (frame === undefined || touched === undefined || !touched.dirty) return;
  const fields = read();
  touched.fields = fields;
  touched.dirty = false;
  if (frame.pages !== null) frame.pages.set(mix.keys?.key(subject), fields);
}

export function pruneHostTouches<I, O>(mix: Mixer<I, O>, reach: number): void {
  if (mix.hostTouches.size === 0) return;
  const first = mix.transport.frames.first?.seq ?? 0;
  for (const [seq, frame] of mix.hostTouches) {
    if (!(frame.at < reach || seq < first) || seq === mix.transport.seq) continue;
    if (frame.pages !== null)
      for (const [key, fields] of frame.pages)
        pageOut(mix, 'host', SUBJECT_HOST, key, [frame], () => fields, reach, 1);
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
  const subject = mix.keys?.subject(record.subject, objectPage(record));
  if (subject === GONE) return;
  let frame = mix.hostTouches.get(record.seq);
  if (frame === undefined) {
    frame = { at: record.at, seq: record.seq, subjects: new Store(), pages: null };
    mix.hostTouches.set(record.seq, frame);
  }
  frame.subjects.set(subject, { fields: lifeData(record).data as HostFields, dirty: false });
}
