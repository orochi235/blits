import { type Binding, type BoundSpec, bind, type Handle, type Mix } from '@msb235/blits';
import { ParticleSystem } from 'three.quarks';
import type { AttachOptions } from './drive.js';

/** A particle system wired to a mix. Its emitters share it, so it compiles one shader. */
export interface Source<I, O> {
  readonly system: ParticleSystem;
  /**
   * A new emission point on this system, and the mix's subject for it. `opts` are `attach`'s other
   * options.
   */
  at(position: AttachOptions['at'], opts?: Omit<AttachOptions, 'at'>): Emitter<I, O>;
  /**
   * A clone of the system (`system.clone()`), wired as a source of its own with no emitters. It
   * shares the material, and its `emitter` starts untransformed: add it to the scene and place it.
   */
  copy(): Source<I, O>;
  /** Drops every emitter on it, and any dropped before whose voices a seek back revived. The system stays the host's to take out of its scene. */
  drop(): void;
}

/** One emission point on a source, and the mix's subject for it. */
export interface Emitter<I, O> {
  readonly source: Source<I, O>;
  /**
   * Cues a voice on this emitter alone; the spec omits `subjects` and `target`. Its subject is the
   * emitter, so a patch written for emitters plays here whatever else the mix holds.
   */
  cue(spec: BoundSpec<Emitter<I, O>, O>): Handle<I>;
  /**
   * Emits `n` particles, floored, at the next write. It is not on the tape, so a seek does not replay
   * it; a burst that has to survive a seek is a patch `send`. Throws once dropped, as `cue` does.
   */
  burst(n: number): void;
  /**
   * Ends the voices cued on it, detaches it, and drops its subject from the mix. Called again after a
   * seek back, it ends the voices the seek revived. Refused inside a patch, it changes nothing.
   */
  drop(): void;
}

/** What `wire` needs of the driver it belongs to. */
export interface Host<I, O> {
  readonly mix: Mix<I, O>;
  attach(subject: I, system: ParticleSystem, opts: AttachOptions): void;
  detach(subject: I): void;
  burst(subject: I, n: number): void;
}

export function wire<I, O>(host: Host<I, O>, system: ParticleSystem): Source<I, O> {
  if (!(system instanceof ParticleSystem))
    throw new TypeError(
      'blits-quarks: wire takes a ParticleSystem, and that is not a ParticleSystem',
    );
  const live = new Set<Emitter<I, O>>();
  // Weak, as `live` lets go of a dropped emitter while a seek back can still revive its voices.
  const cuedOn = new WeakMap<Handle<I>, Emitter<I, O>>();
  const source: Source<I, O> = {
    system,
    at(position, opts) {
      let self: Binding<I, O> | undefined;
      const emitter: Emitter<I, O> = {
        source,
        cue(spec) {
          if (dropped) throw new Error('blits-quarks: that emitter is dropped');
          const handle = (self as Binding<I, O>).cue(spec as unknown as BoundSpec<I, O>);
          cuedOn.set(handle, emitter);
          return handle;
        },
        burst(n) {
          if (dropped) throw new Error('blits-quarks: that emitter is dropped');
          host.burst(emitter as unknown as I, n);
        },
        drop() {
          if (dropped && !host.mix.voices().some((h) => cuedOn.get(h) === emitter)) return;
          let refused = false;
          try {
            (self as Binding<I, O>).drop();
          } catch (error) {
            // Refused inside a read, before anything changed, so a later call can try again.
            refused = ((host.mix as unknown as { readDepth?: number }).readDepth ?? 0) > 0;
            throw error;
          } finally {
            if (!refused && !dropped) {
              dropped = true;
              live.delete(emitter);
              host.detach(emitter as unknown as I);
            }
          }
        },
      };
      let dropped = false;
      self = bind(host.mix, emitter as unknown as I);
      host.attach(emitter as unknown as I, system, { ...opts, at: position });
      live.add(emitter);
      return emitter;
    },
    copy: () => wire(host, system.clone()),
    drop() {
      let failed = false;
      let first: unknown;
      const emitters = new Set(live);
      for (const h of host.mix.voices()) {
        const e = cuedOn.get(h);
        if (e !== undefined) emitters.add(e);
      }
      for (const e of emitters) {
        try {
          e.drop();
        } catch (error) {
          if (!failed) first = error;
          failed = true;
        }
      }
      if (failed) throw first;
    },
  };
  return source;
}
