import { bind, type Channel, type Handle, type Kit, type Mix, type VoiceSpec } from '@msb235/blits';
import { Param, PolySynth, Signal, type Synth, ToneAudioNode } from 'tone';
import { Attempts } from './attempts.js';
import type { Driven, Target } from './drive.js';

/** A Tone node wired to a mix, and the mix's subject for it. */
export interface Sound<N, I, O> {
  readonly node: N;
  /** Cues a voice on this sound alone; the spec names no `subjects`. */
  cue(spec: Omit<VoiceSpec<I, O>, 'subjects'>): Handle<I>;
  /**
   * A new node of the same class from this one's settings (`get()`), wired as a sound of its own:
   * no voices, no connections, nothing shared.
   */
  copy(): Sound<N, I, O>;
  /**
   * Ends the voices cued on it, unwires the node and drops the subject from the mix: its parameters go back to the values they
   * had when wired. The node stays the host's to disconnect and dispose.
   */
  drop(): void;
}

/** What `wire` needs of the driver it belongs to. */
export interface Host<I, O> {
  readonly mix: Mix<I, O>;
  readonly kit: Kit<O> | undefined;
  seconds(): number;
  check(): void;
  /** Holds a target at `time`, s, as the driver does, and returns the time it held at. */
  hold(target: Target, time: number): number;
  hook(subject: I, targets: Driven<O>[], release: () => void): void;
  unhook(subject: I): void;
}

/** Each node some live sound wires, across every driver, to that sound: two would write the same parameters. */
const wired = new WeakMap<object, object>();
const latest = new WeakMap<object, object>();

/** Checks the driver before allocating a node, and disposes the new node if wiring fails. */
export function createSound<I, O, N extends ToneAudioNode>(
  host: Host<I, O>,
  create: () => N,
  prepare?: (node: N) => void,
): Sound<N, I, O> {
  host.check();
  const node = create();
  try {
    prepare?.(node);
    return wire(host, node);
  } catch (error) {
    try {
      node.dispose();
    } catch {
      // Preserve the wiring error if disposing the incomplete node also fails.
    }
    throw error;
  }
}

export function wire<I, O, N extends ToneAudioNode>(host: Host<I, O>, node: N): Sound<N, I, O> {
  if (!(node instanceof ToneAudioNode))
    throw new TypeError('blits-tone: wire takes a Tone node, and that is not a Tone node');
  host.check();
  const kit = host.kit;
  if (kit === undefined) throw new Error('blits-tone: wire needs a kit, passed to drive as `kit`');
  if (wired.has(node)) throw new Error('blits-tone: that node is already wired');

  const bases: [string, Target, number][] = [];
  const targets: Driven<O>[] = [];
  for (const name of Object.keys(kit) as (keyof O & string)[]) {
    const param = (node as unknown as Record<string, unknown>)[name];
    if (!(param instanceof Param || param instanceof Signal)) continue;
    const base = param.value as number;
    const rest = (kit[name] as Channel<unknown>).rest;
    const move = rest === 0 ? (v: number) => base + v : rest === 1 ? (v: number) => base * v : null;
    targets.push([name, param, move]);
    bases.push([name, param, base]);
  }

  let dropped = false;
  const sound: Sound<N, I, O> = {
    node,
    cue: (spec) => self.cue(spec),
    copy() {
      return createSound(
        host,
        () => remake(node),
        (twin) => {
          // `get()` reads today's values. The copy starts from the captured bases.
          const params = twin as unknown as Record<string, { value: number }>;
          for (const [name, , base] of bases) (params[name] as { value: number }).value = base;
        },
      );
    },
    drop() {
      if (dropped) return;
      dropped = true;
      const attempts = new Attempts();
      attempts.run(() => host.unhook(sound as unknown as I));
      release();
      attempts.run(() => {
        if (latest.get(node) !== sound) return;
        const time = host.seconds();
        for (const [, param, base] of bases)
          attempts.run(() => {
            if (latest.get(node) !== sound) return;
            const at = host.hold(param, time);
            if (latest.get(node) === sound) param.setValueAtTime(base, at);
          });
      });
      attempts.run(() => self.drop());
      attempts.rethrow();
    },
  };
  const self = bind(host.mix, sound as unknown as I);
  // A sound detached, or whose driver was cancelled, may be dropped after another sound wired its node.
  const release = (): void => {
    if (wired.get(node) === sound) wired.delete(node);
  };
  host.hook(sound as unknown as I, targets, release);
  wired.set(node, sound);
  latest.set(node, sound);
  return sound;
}

/**
 * A new node of `node`'s class from its settings. A `PolySynth`'s `get()` is its voices' settings,
 * so its own (the voice class, `maxPolyphony`, `volume`) are carried across by hand.
 */
function remake<N extends ToneAudioNode>(node: N): N {
  const make = node.constructor as new (options: unknown) => N;
  if (node instanceof PolySynth) {
    const voice = (node as unknown as { voice: typeof Synth }).voice;
    return new make({
      voice,
      maxPolyphony: node.maxPolyphony,
      volume: node.volume.value,
      options: node.get() as never,
    });
  }
  return new make(node.get());
}
