import type { Kit, Mix } from '@msb235/blits';
import { type EmissionState, Matrix4, ParticleSystem } from 'three.quarks';
import { Authored, birthing } from './authored.js';
import { deliver, type Routed, register, unregister, wholeCount } from './bursts.js';
import { Carry, Sum } from './carry.js';
import type { Emission } from './channels.js';
import { type Emitter, type Host, type Source, wire } from './source.js';

/** A point in world space, as an object or a tuple. */
export type Position = { x: number; y: number; z: number } | readonly [number, number, number];

export interface AttachOptions {
  /** Where the subject emits: a position, or a function asked on each frame it emits. */
  at: Position | (() => Position);
  /**
   * Particles per second added to the pose's `rate`, or a function asked on every write. It is the
   * host's own, so no voice weight scales it, and it emits whether or not any voice plays.
   */
  rate?: number | (() => number);
  /**
   * Whose rotation and scale particles leave with: the system's emitter's world matrix
   * (`'emitter'`, the default), or none, a pure translation to `at` in world coordinates (`'world'`).
   */
  frame?: 'emitter' | 'world';
}

/** The event a patch sends to burst particles at its subject. */
export interface Burst {
  count: number;
}

export interface DriveOptions<O> {
  /** The mix's kit, so the driver knows which of its channels are present before any probe. */
  kit: Kit<O>;
  /** The tag whose events are bursts; without one the driver drains nothing. */
  bursts?: string;
  /**
   * When a system's start values are read as the host's authored ones: at its first `attach`
   * (`'attach'`, the default), or at every `write` (`'write'`), so the host can edit or replace a
   * generator between writes and the driver scales from what it finds.
   */
  capture?: 'attach' | 'write';
  /**
   * How `rate` turns into whole particles: exactly (`'exact'`, the default), so a frame owes what
   * the mix played however its syncs split it, or summed in doubles as a host's own loop sums
   * `rate * dt` (`'float'`), a step for each sync, on the frames that loop emits, a hair late where
   * rounding leaves it under a whole particle. `'float'` lets a host move its own emitter onto `rate` without moving a
   * particle; it gives up emitting the same across a `rebase`, as that loop does.
   */
  carry?: 'exact' | 'float';
}

/**
 * No more arguments where a mix whose subjects are `I` can hold `S`; otherwise one, so a factory
 * called on a mix whose subject type excludes what it makes fails to typecheck.
 */
type Holds<S, I> = [S] extends [I] ? [] : [mixSubjectTypeCannotHoldThis: S];

export interface Driver<I, O = unknown> {
  /**
   * Wires a system to the mix as a `Source`, whose emitters are each a subject of their own. The
   * system needs `worldSpace: true`, as `attach` does.
   */
  wire(system: ParticleSystem, ...check: Holds<Emitter<never, never>, I>): Source<I, O>;
  /** `wire(new ParticleSystem({ worldSpace: true, ...options }))`. */
  particles(
    options: ConstructorParameters<typeof ParticleSystem>[0],
    ...check: Holds<Emitter<never, never>, I>
  ): Source<I, O>;
  attach(subject: I, system: ParticleSystem, opts: AttachOptions): void;
  detach(subject: I): void;
  /** Emits `n` particles, floored, at the subject on the next write, if it is attached. */
  burst(subject: I, n: number): void;
  /**
   * Probes every attached subject and emits what its `rate` owes for the mix time since the last
   * write, or since the driver was made on its first write. Call it after `mix.sync`. Returns
   * `emitted`. Throws inside another write of its own, or while any driver is emitting particles, as
   * from a behavior's `initialize`.
   */
  write(): ReadonlyMap<I, number>;
  /**
   * How many particles each subject emitted at the last write, bursts included; a subject that
   * emitted none is absent. The driver reuses this map, so read it before the next write.
   */
  readonly emitted: ReadonlyMap<I, number>;
}

interface Bound<O> {
  system: ParticleSystem;
  authored: Authored;
  at: AttachOptions['at'];
  rate: AttachOptions['rate'];
  world: boolean;
  pose: O;
  /** What `rate` owes, below one particle. */
  carry: Carry | Sum;
  /** Particles `burst` owes on the next write. */
  extra: number;
  /** Bursts patches sent, owed on the next write. Apart from `extra`, as a seek back takes them back. */
  inbox: Routed[];
}

export function drive<I, O>(
  mix: Mix<I, O>,
  opts: DriveOptions<O> &
    (Pick<O, Extract<keyof O, keyof Emission>> extends Partial<Emission> ? unknown : never),
): Driver<I, O> {
  const kit = opts.kit as object;
  const applies = {
    speed: 'speed' in kit,
    size: 'size' in kit,
    life: 'life' in kit,
    tint: 'tint' in kit,
  };
  const bound = new Map<I, Bound<O>>();
  const tag = opts.bursts;
  const emitted = new Map<I, number>();
  const live = opts.capture === 'write';
  const float = opts.carry === 'float';
  const systems = new Map<ParticleSystem, { authored: Authored; users: number }>();
  const matrix = new Matrix4();
  const state: EmissionState = {
    burstIndex: 0,
    burstWaveIndex: 0,
    burstParticleIndex: 0,
    burstParticleCount: 0,
    isBursting: false,
    time: 0,
    waitEmiting: 0,
    travelDistance: 0,
  };

  let played = mix.played;
  let writing = false;

  const emit = (subject: I, b: Bound<O>, count: number): boolean => {
    const at = typeof b.at === 'function' ? b.at() : b.at;
    if (bound.get(subject) !== b) return false;
    const pose = b.pose as Partial<Emission>;
    const o = pose.offset;
    let x: number;
    let y: number;
    let z: number;
    if ('x' in at) {
      x = at.x;
      y = at.y;
      z = at.z;
    } else {
      x = at[0];
      y = at[1];
      z = at[2];
    }
    // The emitter's world rotation and scale, as quarks itself emits with, unless the frame is
    // the world; either way at the subject's position.
    const world = b.system.emitter.matrixWorld.elements;
    const e = matrix.elements;
    if (b.world) for (let i = 0; i < 12; i++) e[i] = i % 5 === 0 ? 1 : 0;
    else for (let i = 0; i < 12; i++) e[i] = world[i] as number;
    e[12] = x + (o?.[0] ?? 0);
    e[13] = y + (o?.[1] ?? 0);
    e[14] = z + (o?.[2] ?? 0);
    e[15] = 1;
    // Past the system's own bursts, and no time passing: exactly `count` particles, nothing else.
    state.burstIndex = b.system.emissionBursts.length;
    state.burstWaveIndex = 0;
    state.burstParticleIndex = 0;
    state.burstParticleCount = 0;
    state.isBursting = false;
    state.time = 0;
    state.waitEmiting = count;
    state.travelDistance = 0;
    try {
      b.authored.birth(pose, state, matrix);
    } finally {
      if (systems.get(b.system)?.users === 0) systems.delete(b.system);
    }
    return true;
  };

  const host: Host<I, O> = {
    mix,
    attach: (subject, system, o) => driver.attach(subject, system, o),
    detach: (subject) => driver.detach(subject),
    burst: (subject, n) => driver.burst(subject, n),
  };

  const driver: Driver<I, O> = {
    wire: (system, ..._check: unknown[]) => wire(host, system),
    particles: (options, ..._check: unknown[]) =>
      wire(host, new ParticleSystem({ worldSpace: true, ...options })),

    emitted,

    attach(subject, system, { at, rate, frame }) {
      if (bound.has(subject)) throw new Error('blits-quarks: that subject is attached already');
      let held = systems.get(system);
      if (held === undefined) {
        held = { authored: new Authored(system, applies), users: 0 };
        systems.set(system, held);
      }
      held.users++;
      if (tag !== undefined && bound.size === 0) register(mix, tag, bound);
      bound.set(subject, {
        system,
        authored: held.authored,
        at,
        rate,
        world: frame === 'world',
        pose: {} as O,
        carry: float ? new Sum() : new Carry(),
        extra: 0,
        inbox: [],
      });
    },

    detach(subject) {
      const b = bound.get(subject);
      if (b === undefined) return;
      bound.delete(subject);
      if (bound.size === 0 && tag !== undefined) unregister(mix, tag, bound);
      const held = systems.get(b.system);
      if (held !== undefined && --held.users === 0 && !held.authored.birthing) {
        // Captured at every write, they are already back, and the host may have edited them since.
        if (!live) held.authored.restore();
        systems.delete(b.system);
      }
    },

    burst(subject, n) {
      const b = bound.get(subject);
      if (b !== undefined) b.extra += wholeCount(n);
    },

    write() {
      if (writing) throw new Error('blits-quarks: cannot write during another write');
      // quarks keeps the scale and rotation of the emission under way where every system shares them.
      if (birthing())
        throw new Error('blits-quarks: cannot write while another driver is emitting particles');
      writing = true;
      try {
        emitted.clear();
        // A failed write consumes the interval for all systems, including the ones that fail.
        const previous = played;
        const now = mix.played;
        const dt = now > previous ? now - previous : 0;
        const steps = float ? mix.playedSince(previous) : [];
        played = now;
        let failed = false;
        let first: unknown;
        const fail = (error: unknown): void => {
          if (!failed) first = error;
          failed = true;
        };
        const invalid = new Set<ParticleSystem>();
        if (live)
          for (const [system, held] of systems)
            try {
              held.authored.capture();
            } catch (error) {
              invalid.add(system);
              fail(error);
            }
        const pending = new Map<I, { binding: Bound<O>; count: number }>();
        for (const [subject, b] of bound) {
          if (invalid.has(b.system)) continue;
          pending.set(subject, { binding: b, count: b.extra });
          b.extra = 0;
        }
        let lost: Bound<O>[] | undefined;
        for (const [subject, frame] of pending) {
          const b = frame.binding;
          if (bound.get(subject) !== b) {
            pending.delete(subject);
            continue;
          }
          try {
            mix.probe(subject, b.pose);
            const own = typeof b.rate === 'function' ? b.rate() : (b.rate ?? 0);
            const r = ((b.pose as Partial<Emission>).rate ?? 0) + own;
            const owes = Number.isFinite(r * dt) && r * dt > 0;
            if (b.carry instanceof Carry) {
              if (owes) b.carry.add(r, previous, now);
              frame.count += b.carry.take();
            } else if (owes) {
              // Taken after each step, as a loop that ran each of these frames would.
              for (const step of steps) {
                b.carry.add(r, step);
                frame.count += b.carry.take();
              }
            }
          } catch (error) {
            pending.delete(subject);
            lost ??= [];
            lost.push(b);
            fail(error);
          }
        }
        if (tag !== undefined) {
          const sent = mix.drain<Burst | null>(tag);
          if (sent.length > 0) deliver(mix, tag, sent);
          // An attachment made during this write has a frame of its own to come, so it keeps its bursts.
          if (lost !== undefined) for (const b of lost) b.inbox = [];
        }
        for (const [subject, { binding: b, count: owed }] of pending) {
          let count = owed;
          if (b.inbox.length > 0) {
            for (const routed of b.inbox) count += routed.count;
            b.inbox = [];
          }
          if (count <= 0 || bound.get(subject) !== b) continue;
          const before = b.system.particleNum;
          try {
            if (!Number.isSafeInteger(count))
              throw new RangeError(
                'blits-quarks: a write owes more than a safe integer particle count',
              );
            if (emit(subject, b, count)) emitted.set(subject, count);
          } catch (error) {
            const born = b.system.particleNum - before;
            if (born > 0) emitted.set(subject, born);
            fail(error);
          }
        }
        if (failed) throw first;
        return emitted;
      } finally {
        writing = false;
      }
    },
  };
  return driver;
}
