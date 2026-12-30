import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { same } from './host-equal.js';
import { GONE, isObjectSubject, type Key, lifeData, objectPage } from './page-records.js';
import { pageOut } from './paging.js';
import { isReference, Store } from './seek/store.js';

/** Distinguishes a scoped host record from a mix-wide one, even for the unit subject. */
export const SUBJECT_HOST = 0;

export type HostFields = Record<string, unknown>;
/** What the probes of one frame read of the host, `fields` the latest. */
export interface HostLogged {
  at: number;
  seq: number;
  fields: HostFields;
  /** What a step earlier in the frame may have read, before a touch of the whole mix. */
  earlier?: readonly HostFields[];
}

/** `wide` is the frame's when the latest snapshot was taken: behind it, a mix-wide touch came since. */
type SubjectFields = {
  snapshots?: readonly HostFields[];
  dirty: boolean;
  wide: number;
  pendingWide?: number;
};
type HostPage = { entry: SubjectFields; objectSubject: boolean };

class TouchSubjects<I> extends Store<I, SubjectFields> {
  private readonly references: WeakRef<object>[] = [];

  override set(subject: I, entry: SubjectFields): void {
    if (isReference(subject) && !this.has(subject)) this.references.push(new WeakRef(subject));
    super.set(subject, entry);
  }

  copy(): TouchSubjects<I> {
    const copy = new TouchSubjects<I>();
    for (const [subject, entry] of this.valuesById()) copy.set(subject, { ...entry });
    for (const ref of this.references) {
      const subject = ref.deref() as I | undefined;
      if (subject === undefined) continue;
      const entry = this.get(subject);
      if (entry !== undefined) copy.set(subject, { ...entry });
    }
    return copy;
  }
}

export interface HostTouchFrame<I> {
  at: number;
  seq: number;
  /** How many times the whole mix was touched since the frame's first scoped touch. */
  wide: number;
  subjects: TouchSubjects<I>;
  pages: Map<Key, HostPage> | null;
}

export function touchHost<I, O>(mix: Mixer<I, O>, subjects: [subject?: I]): void {
  if (!mix.keepsInputs || mix.projecting) return;
  const seq = mix.transport.seq;
  if (subjects.length === 0) {
    mix.hostRead = -1;
    // Each subject's snapshots stay, for a step that read them, but none is its latest value now.
    const scoped = mix.hostTouches.get(seq);
    if (scoped !== undefined) scoped.wide++;
    return;
  }
  const subject = subjects[0] as I;
  let frame = mix.hostTouches.get(seq);
  if (frame === undefined) {
    frame = {
      at: mix.sampled,
      seq,
      wide: 0,
      subjects: new TouchSubjects(),
      pages: mix.keys === null ? null : new Map(),
    };
    mix.hostTouches.set(seq, frame);
  }
  const entry = frame.subjects.get(subject);
  if (entry === undefined)
    frame.subjects.set(subject, { dirty: true, wide: -1, pendingWide: frame.wide });
  else {
    entry.dirty = true;
    entry.pendingWide = frame.wide;
  }
}

/** Records a dirty scoped value and reports whether a scoped value is in force. */
export function recordHostTouch<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  read: () => HostFields,
): boolean {
  const frame = mix.hostTouches.get(mix.transport.seq);
  const touched = frame?.subjects.get(subject);
  if (frame === undefined || touched === undefined) return false;
  if (!touched.dirty || touched.pendingWide !== frame.wide)
    return touched.wide === frame.wide && touched.snapshots !== undefined;
  // The key first: a host's `keyOf` that throws leaves the touch waiting, so the next probe asks again.
  const key = frame.pages === null ? undefined : mix.keys?.key(subject);
  const fields = read();
  touched.snapshots = withLatest(touched.snapshots, fields);
  touched.dirty = false;
  touched.wide = frame.wide;
  frame.pages?.set(key, { entry: touched, objectSubject: isObjectSubject(subject) });
  return true;
}

/** `snapshots`, each value once, with `fields` as the latest. */
function withLatest(
  snapshots: readonly HostFields[] | undefined,
  fields: HostFields,
): readonly HostFields[] {
  return [...(snapshots ?? []).filter((was) => !same(was, fields)), fields];
}

/** Notes what the mix's probes read of the host from now on in frame `seq`, where it changed. */
export function logHost(log: HostLogged[], at: number, seq: number, fields: HostFields): void {
  const prev = log[log.length - 1];
  if (prev !== undefined && same(prev.fields, fields)) return;
  if (prev?.seq !== seq) {
    log.push({ at, seq, fields });
    return;
  }
  prev.earlier = withLatest(prev.earlier, prev.fields);
  prev.fields = fields;
}

/** What a page keeps of a `HostLogged`: its fields, or a list with them last where some came earlier. */
export function packLogged({ earlier, fields }: HostLogged): HostFields | readonly HostFields[] {
  return earlier === undefined ? fields : [...earlier, fields];
}

export function unpackLogged({ at, seq, data }: Paged): HostLogged {
  if (!Array.isArray(data)) return { at, seq, fields: data as HostFields };
  return { at, seq, fields: data[data.length - 1] as HostFields, earlier: data.slice(0, -1) };
}

/** A subject's snapshots as a page keeps them, a null after them where none is its latest value. */
function packTouched(entry: SubjectFields, wide: number): readonly (HostFields | null)[] {
  const snapshots = entry.snapshots ?? [];
  return entry.wide === wide ? snapshots : [...snapshots, null];
}

export function pruneHostTouches<I, O>(mix: Mixer<I, O>, reach: number): void {
  if (mix.hostTouches.size === 0) return;
  const frames = mix.transport.frames;
  const seed = frames.at(reach);
  for (const [seq, frame] of mix.hostTouches) {
    if (seq === mix.transport.seq || seq === seed?.seq) continue;
    const retained = frames.numbered(seq);
    if (retained !== undefined && retained.at >= reach) continue;
    if (frame.pages !== null)
      for (const [key, { entry, objectSubject }] of frame.pages)
        pageOut(
          mix,
          'host',
          SUBJECT_HOST,
          key,
          [frame],
          () => packTouched(entry, frame.wide),
          reach,
          1,
          undefined,
          objectSubject,
        );
    mix.hostTouches.delete(seq);
  }
}

/** Captures what scoped reads had recorded when the projection was made. */
export function captureTouches<I>(frame: HostTouchFrame<I>): HostTouchFrame<I> {
  return { ...frame, subjects: frame.subjects.copy(), pages: null };
}

/** The host fields a touch of `subject` alone left in force in `frame`; undefined for the mix's own. */
export function touchedFields<I>(frame: HostTouchFrame<I>, subject: I): HostFields | undefined {
  const entry = frame.subjects.get(subject);
  return entry?.wide === frame.wide ? entry.snapshots?.at(-1) : undefined;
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
      wide: 0,
      subjects: new TouchSubjects(),
      pages: mix.keys === null ? null : new Map(),
    };
    mix.hostTouches.set(record.seq, frame);
  }
  const live = frame.subjects.get(subject);
  if (live?.snapshots !== undefined) return;
  const data = lifeData(record).data as HostFields | (HostFields | null)[];
  // A store written before a frame kept every snapshot holds one alone.
  const kept = Array.isArray(data) ? data : [data];
  const snapshots = kept.filter((fields) => fields !== null);
  const wide = snapshots.length === kept.length ? frame.wide : -1;
  const entry = { snapshots, dirty: live?.dirty ?? false, wide, pendingWide: live?.pendingWide };
  frame.subjects.set(subject, entry);
  frame.pages?.set(record.subject, { entry, objectSubject });
}
