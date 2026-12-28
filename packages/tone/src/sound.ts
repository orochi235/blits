import { type BoundSpec, bind, type Channel, type Handle, type Kit, type Mix } from '@msb235/blits';
import {
  type BaseContext,
  Param,
  Player,
  PolySynth,
  Signal,
  type Synth,
  type ToneAudioBuffer,
  ToneAudioNode,
} from 'tone';
import { Attempts } from './attempts.js';
import type { Driven, Target } from './drive.js';

/** A Tone node wired to a mix, and the mix's subject for it. */
export interface Sound<N, I, O> {
  readonly node: N;
  /**
   * Cues a voice on this sound alone; the spec omits `subjects` and `target`. Its subject is the
   * sound, so a patch written for sounds plays here whatever else the mix holds.
   */
  cue(spec: BoundSpec<Sound<N, I, O>, O>): Handle<I>;
  /**
   * A new node of the same class from this one's settings (`get()`), wired as a sound of its own:
   * no voices or connections. A copy of a `Player` with nothing loaded gets the next sample it loads.
   */
  copy(): Sound<N, I, O>;
  /**
   * Ends the voices cued on it, unwires the node and drops the subject from the mix: its parameters go back to the values they
   * had when wired. The node stays the host's to disconnect and dispose.
   */
  drop(): void;
}

/** Custom construction for a subclass whose constructor does not take Tone's options object. */
export interface WireOptions<N> {
  /** Builds a fresh node on the same context. Called when `Sound.copy()` is requested. */
  copy?: (source: N) => N;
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
  unhook(subject: I, reset: ReadonlySet<Target>): void;
  available(target: Target): boolean;
}

/** Each node some live sound wires, across every driver, to that sound: two would write the same parameters. */
const wired = new WeakMap<object, object>();
const latest = new WeakMap<object, object>();

/**
 * Whether a channel can hold one number. A replacing one has no rest to tell by, so its kind says
 * whether it holds a list; a custom one with neither is taken to hold a number.
 */
function holdsNumber({ rest, kind }: Channel<unknown>): boolean {
  if (rest !== undefined) return rest === null || typeof rest === 'number';
  return !/^(vec|color|ink)\(/.test(kind ?? '');
}

/** Checks the driver before allocating a node, and disposes the new node if wiring fails. */
export function createSound<I, O, N extends ToneAudioNode>(
  host: Host<I, O>,
  create: () => N,
  prepare?: (node: N) => void,
  options?: WireOptions<N>,
): Sound<N, I, O> {
  host.check();
  const node = create();
  try {
    prepare?.(node);
    return wire(host, node, options);
  } catch (error) {
    try {
      node.dispose();
    } catch {
      // Preserve the wiring error if disposing the incomplete node also fails.
    }
    throw error;
  }
}

export function wire<I, O, N extends ToneAudioNode>(
  host: Host<I, O>,
  node: N,
  options?: WireOptions<N>,
): Sound<N, I, O> {
  if (!(node instanceof ToneAudioNode))
    throw new TypeError('blits-tone: wire takes a Tone node, and that is not a Tone node');
  host.check();
  const kit = host.kit;
  if (kit === undefined) throw new Error('blits-tone: wire needs a kit, passed to drive as `kit`');
  if (wired.has(node)) throw new Error('blits-tone: that node is already wired');

  const bases: [string, Target, number][] = [];
  const targets: Driven<O>[] = [];
  // As the mix reads its kit, so a channel it folds is one wired here, enumerable or not.
  for (const name of Object.getOwnPropertyNames(kit) as (keyof O & string)[]) {
    const channel = kit[name] as Channel<unknown>;
    if (!holdsNumber(channel)) continue;
    const param = (node as unknown as Record<string, unknown>)[name];
    if (!(param instanceof Param || param instanceof Signal)) continue;
    const base = param.value as number;
    const { rest } = channel;
    const move = rest === 0 ? (v: number) => base + v : rest === 1 ? (v: number) => base * v : null;
    targets.push([name, param, move]);
    bases.push([name, param, base]);
  }

  const token = {};
  let unwired = false;
  const sound: Sound<N, I, O> = {
    node,
    cue: (spec) => self.cue(spec as unknown as BoundSpec<I, O>),
    copy() {
      return createSound(
        host,
        () => {
          const twin = options?.copy?.(node) ?? remake(node);
          if (twin === node || wired.has(twin))
            throw new Error('blits-tone: copy must construct a fresh node');
          return twin;
        },
        (twin) => {
          if (twin.context !== node.context)
            throw new Error('blits-tone: a copy needs the original audio context');
          // `get()` reads today's values. The copy starts from the captured bases.
          const params = twin as unknown as Record<string, { value: number }>;
          for (const [name, , base] of bases) (params[name] as { value: number }).value = base;
        },
        options,
      );
    },
    drop() {
      const attempts = new Attempts();
      try {
        // On every call: a seek back can bring voices cued here back, and a replayed drop cuts them.
        self.drop();
      } catch (error) {
        // Refused inside a read, before anything changed, so a later call can try again.
        if ((host.mix as unknown as { readDepth?: number }).readDepth) throw error;
        attempts.run(() => {
          throw error;
        });
      }
      if (unwired) return attempts.rethrow();
      unwired = true;
      const reset = new Set(bases.map(([, param]) => param));
      attempts.run(() => host.unhook(sound as unknown as I, reset));
      release();
      attempts.run(() => {
        if (latest.get(node) !== token) return;
        const time = host.seconds();
        for (const [, param, base] of bases)
          attempts.run(() => {
            if (latest.get(node) !== token || !host.available(param)) return;
            const at = host.hold(param, time);
            if (latest.get(node) === token && host.available(param)) param.setValueAtTime(base, at);
          });
      });
      attempts.rethrow();
    },
  };
  const self = bind(host.mix, sound as unknown as I);
  // A sound detached, or whose driver was cancelled, may be dropped after another sound wired its node.
  const release = (): void => {
    if (wired.get(node) === token) wired.delete(node);
  };
  host.hook(sound as unknown as I, targets, release);
  wired.set(node, token);
  latest.set(node, token);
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
      context: node.context,
      voice,
      maxPolyphony: node.maxPolyphony,
      volume: node.volume.value,
      options: node.get() as never,
    });
  }
  if (node instanceof Player) {
    const twin = new make({
      ...node.get(),
      context: node.context,
      url: samplesOf(node.buffer, node.context),
      autostart: false,
    });
    if (!node.loaded) fillOnLoad(node.buffer, twin as unknown as Player);
    return twin;
  }
  return new make({ ...node.get(), context: node.context });
}

/** A copy of what `source` has loaded, played forward; undefined for nothing yet. */
function samplesOf(
  source: ToneAudioBuffer,
  context: BaseContext,
): ReturnType<ToneAudioBuffer['get']> {
  const original = source.get();
  if (original === undefined) return undefined;
  const { numberOfChannels, length, sampleRate } = original;
  const copy = context.createBuffer(numberOfChannels, length, sampleRate);
  for (let i = 0; i < numberOfChannels; i++) {
    const samples = original.getChannelData(i);
    copy.copyToChannel(source.reverse ? samples.slice().reverse() : samples, i);
  }
  return copy;
}

/**
 * Gives `twin` a copy of the next sample `source` loads, unless it is disposed or has one by then.
 * Tone does not say whether a load is under way, so a player with nothing loaded is taken to be.
 */
function fillOnLoad(source: ToneAudioBuffer, twin: Player): void {
  const { context } = twin;
  const before = source.onload;
  const filling = (loaded: ToneAudioBuffer): void => {
    // Another copy made since can hold this one in its chain, where it has nothing left to do.
    if (source.onload === filling) source.onload = before;
    try {
      before.call(source, loaded);
    } finally {
      const samples = twin.disposed || twin.loaded ? undefined : samplesOf(source, context);
      if (samples !== undefined) {
        twin.buffer.set(samples);
        // As a load of its own ends, which also fills a copy made of this one meanwhile.
        twin.buffer.onload(twin.buffer);
      }
    }
  };
  source.onload = filling;
}
