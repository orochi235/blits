import type { Handle, Mix, VoiceSpec } from '../../types.js';
import type { PlaceGroup } from '../history/seek/places.js';
import { calling, madeTo, replayPosition, stampEntry } from '../history/tape/tape.js';
import type { Mixer } from '../mix/mixer.js';
import { type Reader, refuseInRead } from '../mix/refuse.js';
import type { Made } from '../time/transport/stamps.js';
import { VoiceHandle } from './handle.js';

/**
 * A bound cue supplies the subject itself.
 *
 * @category mix
 */
export type BoundSpec<I, O, H = unknown> = Omit<VoiceSpec<I, O, H>, 'subjects' | 'target'> & {
  subjects?: never;
  target?: never;
};

/**
 * A subject's own `cue` and `drop`, from {@link bind}.
 *
 * @category mix
 */
export interface Binding<I, O, H = unknown> {
  /** Cues a voice on this subject alone; the spec omits `subjects` and `target`. */
  cue(spec: BoundSpec<I, O, H>): Handle<I>;
  /** Cuts every voice cued here that is still playing, and drops the subject from the mix. */
  drop(): void;
}

/**
 * Binds a cue and a drop to one subject of `mix`, as a companion's emitter, sound, or body cues on
 * itself. A cue after `drop` throws.
 *
 * @category mix
 */
export function bind<I, O, H = unknown, J extends I = I>(
  mix: Mix<I, O, H>,
  subject: J,
): Binding<J, O, H> {
  const transport = (mix as unknown as Mixer<I, O>).transport;
  let closed:
    | {
        seq: number;
        group: PlaceGroup | undefined;
        made: Made | undefined;
        replay: ReturnType<typeof replayPosition>;
      }
    | undefined;

  const dropStands = (): boolean => {
    if (closed === undefined) return false;
    if (transport === undefined || transport.history === undefined) return true;
    const replay = replayPosition(transport);
    if (replay !== undefined && closed.replay === replay) return true;
    const made = closed.group?.made ?? closed.made;
    const tape = transport.tape;
    if (made === undefined || tape === undefined) return closed.seq <= transport.seq;
    const k = made.k;
    if (k <= transport.stamps.floor) return true;
    if (k > (replay?.before ?? madeTo(tape))) return false;
    return stampEntry(transport, tape, tape.depthAt(k) - 1) === made;
  };

  const cueClosed = (): boolean =>
    closed !== undefined &&
    (transport === undefined || replayPosition(transport) === undefined || dropStands());
  let dropping = false;
  // Weak, and never pruned on `done`: a seek back can bring a voice that ended back on its handle.
  const cued = new WeakSet<Handle<I>>();
  return {
    cue(spec) {
      if (cueClosed()) throw new Error('blits: that bound subject is dropped');
      if (spec.subjects !== undefined)
        throw new Error('blits: a bound subject names its own subject; cue it without `subjects`');
      if (spec.target !== undefined)
        throw new Error('blits: a bound subject names its own subject; cue it without `target`');
      if (transport !== undefined) transport.hushed++;
      try {
        const h = mix.cue({ ...spec, subjects: [subject] });
        cued.add(h);
        if (cueClosed()) {
          cut(h);
          mix.drop(subject);
        }
        return h;
      } finally {
        transport?.unhush();
      }
    },
    drop() {
      // Refused before anything changes, so the binding stays whole.
      refuseInRead(mix as unknown as Reader, 'drop');
      if (dropping) return;
      const live = mix.voices().filter((h) => cued.has(h));
      // The binding stays closed to new cues, but a seek can bring its earlier voices back.
      if (live.length === 0 && dropStands()) return;
      dropping = true;
      if (transport !== undefined) transport.hushed++;
      try {
        for (const h of live) cut(h);
        mix.drop(subject);
        const seq = transport?.seq ?? -1;
        const tape = transport?.tape;
        const group = transport === undefined ? undefined : calling.get(transport);
        const replay = transport === undefined ? undefined : replayPosition(transport);
        const made =
          transport !== undefined && tape !== undefined && group === undefined
            ? stampEntry(transport, tape, tape.undoDepth() - 1)
            : undefined;
        closed = { seq, group, replay, made };
      } finally {
        dropping = false;
        transport?.unhush();
      }
    },
  };
}

/** Also cuts a voice whose fade is already under way. */
function cut<I>(h: Handle<I>): void {
  if (h instanceof VoiceHandle && h.cutQuiet()) return;
  h.rise({ over: 0 });
  h.fade({ over: 0 });
}
