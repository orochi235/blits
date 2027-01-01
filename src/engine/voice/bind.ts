import type { Handle, Mix, VoiceSpec } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import { type Reader, refuseInRead } from '../mix/refuse.js';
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
  let dropped = false;
  let dropping = false;
  // Weak, and never pruned on `done`: a seek back can bring a voice that ended back on its handle.
  const cued = new WeakSet<Handle<I>>();
  return {
    cue(spec) {
      if (dropped) throw new Error('blits: that bound subject is dropped');
      if (spec.subjects !== undefined)
        throw new Error('blits: a bound subject names its own subject; cue it without `subjects`');
      if (spec.target !== undefined)
        throw new Error('blits: a bound subject names its own subject; cue it without `target`');
      if (transport !== undefined) transport.hushed++;
      try {
        const h = mix.cue({ ...spec, subjects: [subject] });
        cued.add(h);
        if (dropped) {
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
      if (dropped && live.length === 0) return;
      dropping = true;
      if (transport !== undefined) transport.hushed++;
      try {
        for (const h of live) cut(h);
        mix.drop(subject);
        dropped = true;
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
