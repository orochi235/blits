import type { Handle, Mix, VoiceSpec } from '../../types.js';
import { type Reader, refuseInRead } from '../mix/refuse.js';

/**
 * A bound cue supplies the subject itself.
 *
 * @category mix
 */
export type BoundSpec<I, O, H = unknown> = Omit<VoiceSpec<I, O, H>, 'subjects' | 'target'>;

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
export function bind<I, O, H = unknown>(mix: Mix<I, O, H>, subject: I): Binding<I, O, H> {
  let dropped = false;
  // Weak, and never pruned on `done`: a seek back can bring a voice that ended back on its handle.
  const cued = new WeakSet<Handle<I>>();
  return {
    cue(spec) {
      if (dropped) throw new Error('blits: that bound subject is dropped');
      if ('subjects' in spec)
        throw new Error('blits: a bound subject names its own subject; cue it without `subjects`');
      if ('target' in spec)
        throw new Error('blits: a bound subject names its own subject; cue it without `target`');
      const h = mix.cue({ ...spec, subjects: [subject] } as VoiceSpec<I, O, H>);
      cued.add(h);
      if (dropped) {
        cut(h);
        mix.drop(subject);
      }
      return h;
    },
    drop() {
      // Refused before anything changes, so the binding stays whole.
      refuseInRead(mix as unknown as Reader, 'drop');
      if (dropped) return;
      dropped = true;
      for (const h of mix.voices())
        if (cued.has(h)) {
          cut(h);
        }
      mix.drop(subject);
    },
  };
}

/** Also cuts a voice whose fade is already under way. */
function cut<I>(h: Handle<I>): void {
  h.rise({ over: 0 });
  h.fade({ over: 0 });
}
