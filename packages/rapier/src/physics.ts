import {
  type BoundSpec,
  bind,
  type Handle,
  type Kit,
  type Mix,
  type MixOptions,
  mix,
  patch,
  type Setting,
  type Signal,
  watched,
} from '@msb235/blits';
import type { Pose2, Pose3 } from './channels.js';
import { type Frame, FrameLog, type Goals, type Pushes } from './frames.js';
import { Authored } from './holds.js';
import { dimsOf, type Goal, type Placed, type RapierModule, type RapierWorld } from './rapier.js';
import { snapshot, snapshotBody } from './snapshot.js';
import { paging, physicsStore } from './store.js';
import { madeSince, observeTape, standOf } from './tape.js';
import {
  applyLog,
  copy,
  createWorlds,
  type Entry,
  finish,
  insert,
  pack,
  type State,
  step as stepWorld,
  unpack,
} from './world.js';

/**
 * What `physics` takes: a mix's options, the Rapier module, and the world's gravity. There is no
 * `keyOf`: every subject is the driver's own, and it keys them itself for a history store.
 */
export interface PhysicsOptions<H> extends Omit<MixOptions<H>, 'keyOf'> {
  /** An initialized Rapier module. `@dimforge/rapier3d-compat` makes a 3D world, `rapier2d-compat` a 2D one. */
  rapier: RapierModule;
  /** Default: `[0, -9.81]` or `[0, -9.81, 0]`. */
  gravity?: readonly number[];
  /**
   * The weight of every body's simulated voice, a signal reading each body. A signal hands a body
   * between physics and authored motion with no weight written from the frame loop. Default 1.
   */
  weight?: number | Signal<object, H>;
}

/** A rigid body: the mix's subject for its pose, with its controls beside it. */
export interface Body<O, H> {
  readonly key: number;
  /** The subject whose `force` and `torque` push the body, read before the world steps. */
  readonly controls: object;
  /** The voice that shows the body where the world puts it, in `Physics.role`, at `PhysicsOptions.weight`. */
  readonly simulated: Handle<object>;
  /** Cues a voice on the body's pose. In `Physics.role` it is an alternative to the simulation; outside it, it adds on top. */
  cue(spec: BoundSpec<Body<O, H>, O, H>): Handle<object>;
  /** Cues a voice on the body's controls. Throws once the physics is closed. */
  drive(spec: BoundSpec<object, O, H>): Handle<object>;
  /** Applies an impulse once, on the step after the mix's current time, and again on any replay through it. Throws once the physics is closed. */
  impulse(v: readonly number[]): void;
  /** Takes the body out of the world on the step after the mix's current time. A seek back before then brings it back. */
  drop(): void;
}

/** A Rapier world held in a blits mix. */
export interface Physics<O, H> {
  readonly mix: Mix<object, O, H>;
  /** The role every body's simulated voice plays. */
  readonly role: string;
  /**
   * Adds a body made from Rapier's descriptions, on the step after the mix's current time, or on
   * the first step before the mix has synced. Throws once closed.
   */
  body(desc: unknown, ...colliders: unknown[]): Body<O, H>;
  /** Syncs the mix to `now`, then calls `step`. Call it in place of `mix.sync`; on a transport, call `step`. */
  sync(now: number): void;
  /**
   * Reads every body's controls and steps the world to the mix's time. On a transport, call it each
   * frame after the transport's `sync`. Before the first sync it does nothing.
   */
  step(): void;
  /**
   * The world as it stands after the last `sync`, for reading. A change made to it directly is not
   * recorded: a seek that replays from a copy of the world made before it loses it, and one from a
   * copy made after keeps it. Copies loaded from a history store use the body description’s
   * `userData`. Make a change that must replay through `impulse`, `drive`, `cue`, or `drop`.
   */
  world(): RapierWorld | undefined;
  /**
   * Closes the mix and frees every Rapier world it holds, which JavaScript's collector cannot.
   * Call it in place of `mix.close` when done; a closed physics no longer steps. Closing it again
   * does nothing.
   */
  close(): void;
}

const ROLE = 'physics';

/** A world the driver cued, which a tape's branch may bring back. */
interface Cued {
  readonly voice: Handle<object>;
  /** The mix time its fixed steps count from. */
  readonly origin: number;
  /** The state it plays on from, where it took over from a world whose voice ended. */
  readonly after?: State | undefined;
  /** The mix time by which it had ended, while it has. */
  over?: number | undefined;
}

const copyOf = (r: number | readonly number[]): number | number[] =>
  typeof r === 'number' ? r : [...r];

/** Makes a mix that holds a Rapier world, stepped on its `stepMs` clock and replayed by its history. */
export function physics<O extends Pose2 | Pose3, H extends object = Record<string, never>>(
  kit: Kit<O>,
  opts: PhysicsOptions<H>,
): Physics<O, H> {
  const { rapier, gravity, weight, ...rest } = opts;
  const dims = dimsOf(rapier);
  const rotation = kit.rotation.rest;
  const torque = kit.torque.rest;
  if (
    kit.position.rest?.length !== dims.n ||
    kit.force.rest?.length !== dims.n ||
    (dims.n === 2
      ? typeof rotation !== 'number' || typeof torque !== 'number'
      : !Array.isArray(rotation) ||
        rotation.length !== 4 ||
        !Array.isArray(torque) ||
        torque.length !== 3)
  )
    throw new TypeError(
      `blits-rapier: the kit must provide ${dims.n}D position, force, rotation and torque`,
    );
  // Its own copy: a world cued later is made from it, after the host may have written to its array.
  const g = [...(gravity ?? (dims.n === 2 ? [0, -9.81] : [0, -9.81, 0]))];
  const stepMs = rest.stepMs ?? 1000 / 60;
  if (!Number.isFinite(stepMs) || stepMs <= 0)
    throw new RangeError('blits-rapier: stepMs must be finite and positive');
  // Two frames' mix times this close are one frame played again, rounded apart.
  const EPS = stepMs * 1e-9;
  const name = rest.name ?? 'physics';
  const transport = rest.transport;
  // A mix naming no history keeps the one a debugger gives mixes made from now on.
  const history =
    transport === undefined
      ? (rest.history ?? (rest.listed === false ? undefined : watched().history))
      : transport.history;
  const outer = history?.store;
  if (outer !== undefined && transport !== undefined && !paging.has(outer))
    throw new Error(
      "blits-rapier: a physics mix on a transport with a history store needs the transport's store made with physicsStore(store), so the world's frames page with it",
    );
  // A store already wrapped pages frames as it is: wrapped again, its frames never reach the outer one.
  const store = outer === undefined || paging.has(outer) ? outer : physicsStore(outer);
  // Every world cued, first to last, and the one the last `find` answered.
  const cued: Cued[] = [];
  let world: Cued | undefined;
  // Where the steps of the world last found count from. Match the mix's fixed grid, including its
  // rounding of a whole count.
  let origin = 0;
  const stepAt = (at: number, from = origin) => Math.floor((at - from) / stepMs + 1e-9);
  const frames = new FrameLog(
    name,
    (at) => stepAt(at),
    () => m,
    () => (history === undefined ? 0 : m.historyMs),
  );
  /** How far back a world is kept, ms: to the copy a replay to the end of history starts from. */
  const keep = () =>
    history === undefined ? 0 : m.historyMs + (history.every ?? 200) + 2 * stepMs;
  // Every subject is the driver's own: the world, each body and each body's controls.
  const keys = new WeakMap<object, string>();
  const m = mix<object, O, H>(kit, {
    ...rest,
    ...(store !== undefined && transport === undefined
      ? { history: { ...(history as NonNullable<typeof history>), store } }
      : {}),
    stepMs,
    name,
    keyOf: (subject: object) => keys.get(subject) as string,
    labelOf: rest.labelOf ?? ((subject: object) => keys.get(subject)),
  });
  /**
   * The mix's time as everything it hands a patch counts it: its clock, rounded down by the `grid` in
   * force. `m.now` is the exact clock, which reads another time on a frame between two grid marks.
   */
  const time = (): number => (m as { readonly sampled?: number }).sampled ?? m.now;
  // Only once the mix is made, so a mix its transport refuses pages nothing in.
  if (store !== undefined) paging.get(store)?.add(frames);
  const log: Entry[] = [];
  // The world as the last probe at the mix's time found it, and whether `read` is making one.
  let seen: State | undefined;
  let reading = false;
  let live: State | undefined;
  const userData = new Map<number, unknown>();
  const worlds = createWorlds(rapier, userData);
  let closed = false;

  /** Gives a world first read before it has stepped the bodies added before then. */
  const begin = (s: State, at: number) => {
    if (!Number.isNaN(s.t)) return;
    applyLog(s, worlds.of(s), log, at, EPS, dims);
    finish(s, at);
  };
  const see = (setting: Setting<unknown, H>) => {
    if (setting.timestamp === time()) seen = setting.state as State;
  };
  // The engine asks a weight on every probe of a voice in the mix, where at gain 0 it calls no `at`.
  const present: Signal<object, H> = (_s, setting) => {
    see(setting);
    return 1;
  };
  /** Takes the step ending at `end`, on what the frame that reached it read. */
  const take = (s: State, w: RapierWorld, end: number, ms: number, start: number) =>
    stepWorld(s, w, log, frames.atStep(stepAt(end, start)), end, ms, EPS, dims);
  /** Takes the steps a world owes up to `to`, each logged frame's stretch of them capped by `maxDt`. */
  const catchUp = (s: State, w: RapierWorld, to: number, start: number) => {
    const base = s.t;
    const due = (t: number) => Math.floor((t - base + EPS) / stepMs);
    const most = rest.maxDt === undefined ? due(to) : Math.floor(rest.maxDt / stepMs);
    let taken = 0;
    const reach = (end: number) => {
      for (let n = Math.max(taken + 1, end - most + 1); n <= end; n++)
        take(s, w, base + n * stepMs, stepMs, start);
      taken = Math.max(taken, end);
    };
    // A seek replays many frames in one gap, where play capped each by itself.
    if (most < due(to)) for (const at of frames.between(base, to)) reach(due(at));
    reach(due(to));
  };
  /** The patch of a world whose steps count from `start`, begun empty or as `after` stood. */
  const stepping = (start: number, after?: State) =>
    patch<object, O, State, H>(
      0,
      (_p, _s, setting) => {
        // A closed physics has freed its worlds, which a debugger probing every subject would reach.
        if (closed) return {};
        begin(setting.state, setting.timestamp);
        see(setting);
        return {};
      },
      {
        writes: [],
        state: () =>
          closed
            ? { bytes: null, world: null, handles: new Map(), t: Number.NaN }
            : after === undefined
              ? worlds.create(dims.vector(g))
              : copy(after),
        step: (s, dt, _subject, setting) => {
          if (closed) return;
          // The first probe after a seek steps a copy of the state its weight was read with.
          if (reading) seen = s;
          const w = worlds.of(s);
          const to = setting.timestamp;
          if (Number.isFinite(dt)) {
            if (to > s.t + EPS || Number.isNaN(s.t)) take(s, w, to, dt, start);
          }
          // Reduced motion steps once a frame by Infinity, so animation snaps to its end. A world has
          // no end, so it takes the steps it owes, as it would have.
          else catchUp(s, w, to, start);
        },
        clone: copy,
        pack,
        unpack,
      },
    );
  const WORLD = {};
  keys.set(WORLD, 'world');
  const playing = ({ voice: { state } }: Cued) => state !== 'pending' && state !== 'done';
  /**
   * The world the mix has now, else the first its tape has still to cue again, whose voice is parked.
   * A tape's branches each have their own, so it is asked of the voices and not of the last cue.
   */
  const find = (): Cued | undefined => {
    if (world === undefined || !playing(world))
      world = cued.find(playing) ?? cued.find((w) => w.voice.state === 'pending');
    if (world !== undefined) origin = world.origin;
    return world;
  };
  const cueWorld = () => {
    const at = time();
    // `mix.mute` fades the world's voice with the rest, and the simulation goes on: the world that
    // takes over begins as the last one stood, at its time, and takes the steps owed since.
    const after = live === undefined ? undefined : copy(live);
    if (m.tape === undefined) cued.length = 0;
    // One that ended before history reaches, no seek brings back.
    else
      for (let i = cued.length - 1; i >= 0; i--) {
        const w = cued[i] as Cued;
        w.over = w.voice.state === 'done' ? (w.over ?? at) : undefined;
        if (store === undefined && w.over !== undefined && w.over < at - keep()) cued.splice(i, 1);
      }
    if (after === undefined) {
      origin = at;
      // One begun later than the first needs the calls before it for as long as history reaches it.
      startAt = Number.isNaN(startAt) ? at : Math.max(startAt, at);
    }
    const voice = m.cue({
      patch: stepping(origin, after),
      subjects: [WORLD],
      weight: present,
      ...(after === undefined ? {} : { seek: at - after.t }),
    });
    cued.push({ voice, origin, after });
  };

  let heldAt = Number.NaN;
  const simulated = patch<object, O>(
    0,
    (_p, subject, setting) => {
      // A read at another time sees the world as it stands; see the README.
      const key = (subject as Body<O, H>).key;
      if (setting.timestamp === time()) {
        fresh();
        // The latest authored pose is already on screen, but the world applies it on its next step.
        const held = setting.timestamp === heldAt ? authored.holding[key] : undefined;
        if (held !== undefined) return held.now as Partial<O>;
      }
      const handle = live?.handles.get(key);
      if (live === undefined || handle === undefined) return {};
      const b = worlds.of(live).getRigidBody(handle);
      return { position: dims.position(b), rotation: dims.rotation(b) } as Partial<O>;
    },
    { writes: ['position', 'rotation'] as (keyof O)[] },
  );

  const now = () => (Number.isNaN(m.now) ? Number.NEGATIVE_INFINITY : time());
  // The role a voice plays as the mix reads its spec: its `role`, or a tag `roles` names.
  const roleTags = rest.roles;
  const roleIn = (spec: { role?: string; tags?: readonly string[] }) =>
    spec.role ?? spec.tags?.find((tag) => roleTags?.includes(tag));
  const bodies = new Map<number, Body<O, H>>();
  const out = m.pose();
  const shown = m.pose();
  const roleWeights = new Map<number, number>();
  const authored = new Authored<Body<O, H>>({
    keep,
    paged: store !== undefined,
    voices: () => m.voices(),
    bodyOf: (key) => bodies.get(key),
    present: (body) => live?.handles.has(body.key) ?? false,
    shownOf: (body) => m.probe(body, shown, { role: ROLE, roleWeights }) as unknown as Placed,
    weightOf: (voice) => roleWeights.get(voice.id) ?? 0,
  });
  let next = 0;
  // Each body by its simulated voice's id, which its cue takes again when the tape makes a host call
  // around it again. Kept through `close`, since a transport still plays the closed mix's tape.
  const bySimulated = new Map<number, Body<O, H>>();
  let startAt = Number.NaN;
  // Where the mix stood before the coming frame, whose pushes stand for the stretch from there.
  let from = Number.NEGATIVE_INFINITY;
  // Sought since the world was last read, so the next read steps it to the time sought.
  let stale = false;
  // The tape as the last frame or seek left it. A call it makes again lands in the sync of the
  // frame it was made after, before that frame's probe, where the host made it after the probe.
  let taped = standOf(m.tape);
  let advanced: 'host' | 'tape' | undefined;
  const reconcile = () => {
    const was = taped;
    taped = standOf(m.tape);
    const since =
      was === undefined || taped === undefined || m.tape === undefined
        ? { made: 'none' as const }
        : madeSince(m.tape, was, taped, (id) => frames.kept(id), advanced === 'host');
    advanced = undefined;
    const made = since.made;
    // A tape that reports its steps tells of each call it makes again below.
    if (since.to !== undefined || (unobserve === undefined && made !== 'none')) authored.move();
    // A host call since the last frame starts a future the frames logged ahead are not from, and
    // picking another branch brings that branch's back. Those ahead go aside with the branch they
    // came from, for `switchBranch` to bring back; a future with no calls has no branch.
    if (was !== undefined && (made === 'host' || since.to !== undefined)) {
      if (was.branch === undefined) frames.cut(from);
      else frames.stash(was.branch, from);
      if (since.to !== undefined) frames.unstash(since.to, from);
    }
    return made;
  };
  const unobserve = observeTape(m.tape, ({ kind }) => {
    if (kind === 'branch') reconcile();
    else if (kind === 'redo') {
      advanced ??= 'tape';
      // The host may make a call in the same frame, which `reconcile` answers for instead.
      authored.move();
    } else if (kind === 'push') advanced = 'host';
  });
  const unseek = m.onSeek((s) => {
    if (closed) return;
    const at = time();
    if (s.back) {
      taped = standOf(m.tape);
      advanced = undefined;
    } else {
      reconcile();
      frames.pass(from, at, s.frame);
    }
    // What was logged after the frame kept is from a future the tape makes again.
    if (s.back) {
      for (let i = log.length - 1; i >= 0; i--)
        if ((log[i] as Entry).seq > s.frame) log.splice(i, 1);
      frames.back(s.frame);
    }
    from = at;
    authored.move();
    // The holds and their speed as the frame sought left them, logged by the frame after it.
    const list = frames.list;
    let n = 0;
    while (n < list.length && (list[n] as Frame).at <= at + EPS) n++;
    const after = list[n];
    // With no frame after it, the seek is to the last frame, whose holds stand as they are.
    const held = frames.holdsAt(s.frame);
    heldAt = Number.NaN;
    if (held !== undefined) {
      authored.adopt(held.holds, held.at);
      heldAt = held.at;
    } else if (after !== undefined) {
      const before = Math.min(list[n - 1]?.at ?? at, at);
      authored.adopt(after.holds, before);
      heldAt = before;
    }
    stale = m.seq !== readSeq;
    if (stale) read();
  });
  // The frame the world was last read in, and the mix time played by then.
  let readSeq = Number.NaN;
  let readPlayed = Number.NaN;
  const read = () => {
    if (closed) return;
    stale = false;
    const w = find();
    // Sought past the last frame logged, the steps from there are this frame's, as a long frame's are.
    const last = frames.list[frames.list.length - 1];
    if (last !== undefined && last.at < time() - EPS) {
      // Asked before the seek's own listener, a host call made since the last frame is yet to be noted.
      reconcile();
      const at = time();
      frames.record(
        { at, step: stepAt(at), seq: m.seq, ...sample(), holds: authored.holding },
        from,
      );
    }
    reading = true;
    try {
      m.probe(WORLD);
    } finally {
      reading = false;
    }
    readSeq = m.seq;
    readPlayed = m.played;
    // Whether there is a world is the voice's to say: at a time before its cue it is parked. A probe
    // answered from the pose a grid holds asks no weight, and the world stands as last seen.
    if (w === undefined) {
      // Ended with nothing to take over yet, it stands for `step` to play on from, but not before it.
      if (live !== undefined && live.t > time() + EPS) live = undefined;
    } else if (playing(w)) live = seen;
    else {
      // Between the end of one world and the cue that took over from it, it plays on as that one will.
      live = w.after && copy(w.after);
      if (live !== undefined) catchUp(live, worlds.of(live), time(), w.origin);
    }
    if (live !== undefined) begin(live, time());
    // A seek plays on from a copy, so the world it played before is done with.
    worlds.keep(live);
  };
  let collecting = false;
  /** What every body's controls read now, for the steps this frame takes. */
  const sample = (): { pushes: Pushes; goals: Goals } => {
    const pushes: Pushes = {};
    const goals: Goals = {};
    // Every body's, since a voice cued on its controls through the mix pushes as one `drive` cues.
    collecting = true;
    try {
      for (const body of bodies.values()) {
        const p = m.probe(body.controls, out) as unknown as {
          force: number[];
          torque: number | number[];
          goal?: number[];
          facing?: number | number[];
        };
        const torque = typeof p.torque === 'number' ? [p.torque] : p.torque;
        if (p.force.some((x) => x !== 0) || torque.some((x) => x !== 0))
          pushes[body.key] = [...p.force, ...torque];
        if (p.goal !== undefined || p.facing !== undefined) {
          const g: Goal = {};
          if (p.goal !== undefined) g.position = [...p.goal];
          if (p.facing !== undefined) g.rotation = copyOf(p.facing);
          goals[body.key] = g;
        }
      }
    } finally {
      collecting = false;
    }
    return { pushes, goals };
  };
  const fresh = () => {
    if (!collecting && (stale || (m.seq !== readSeq && m.played === readPlayed))) read();
  };
  // Apart from `body`, so the closures a body keeps do not hold its description once the tape lets go.
  const adding =
    (key: number, desc: unknown, colliders: unknown[]) =>
    (at: number, seq: number): Entry => ({ at, seq, key, kind: 'add', desc, colliders });
  /**
   * Whether a call may change the world and what the driver keeps beside it. Every method of a body
   * and `body` asks here. Once `close` has freed the worlds none may: a host's call that `needs` one
   * throws, and one the tape of a transport the closed mix stays on makes again never does.
   */
  const admits = (needs: boolean): boolean => {
    if (!closed) return true;
    if (needs && !replaying())
      throw new Error('blits-rapier: this physics is closed, so it has no world to change');
    return false;
  };
  const replaying = () => (m as { readonly replaying?: boolean }).replaying === true;
  /** Logs a call on the mix's tape, so the mix makes it again wherever it makes the host's again. */
  const call = (label: string, entry: (at: number, seq: number) => Entry) =>
    m.call(label, () => {
      if (admits(false)) insert(log, entry(now(), m.seq));
    });

  const newBody = (): Body<O, H> => {
    const key = next++;
    const controls = {};
    keys.set(controls, `controls ${key}`);
    const body: Body<O, H> = {
      key,
      controls,
      simulated: undefined as unknown as Handle<object>,
      cue: (spec) => {
        const h = self.cue(spec as unknown as BoundSpec<object, O, H>);
        if (roleIn(spec) === ROLE && admits(false)) authored.track(body, h);
        return h;
      },
      drive: (spec) => {
        admits(true);
        return steer.cue(spec);
      },
      impulse: (v) => {
        if (!admits(true)) return;
        const copied = [...v];
        call('impulse', (at, seq) => ({ at, seq, key, kind: 'impulse', v: copied }));
      },
      // Asked before `m.call`, which would tape the call and cut off the transport's future.
      drop: () => {
        if (admits(false)) call('drop body', (at, seq) => ({ at, seq, key, kind: 'drop' }));
      },
    };
    const self = bind(m, body as object);
    const steer = bind(m, controls);
    keys.set(body, `body ${key}`);
    return body;
  };

  const step = () => {
    heldAt = Number.NaN;
    // Before the first sync there is no frame to read controls in, and a world cued then would catch
    // up from mix time 0 on its first step.
    if (closed || Number.isNaN(m.now)) return;
    // One the tape has yet to cue again is waited for: a cue now would cut it off the tape.
    if (find() === undefined) cueWorld();
    const at = time();
    const seq = m.seq;
    const made = reconcile();
    // On a frame where the tape made calls again, the world takes what the frame read first.
    const first = made === 'tape' ? frames.near(at, EPS) : undefined;
    let { pushes, goals } = sample();
    if (first !== undefined) ({ pushes, goals } = first);
    // A frame taking no step, paused or synced at the time just sought, leaves the frame logged at
    // its time standing: the step ending there read that one.
    else if (!(at === from && frames.has(at, EPS)))
      frames.record({ at, step: stepAt(at), seq, pushes, holds: authored.holding, goals }, from);
    from = at;
    // Stepped before older frames are let go of, since a world behind after a seek steps through them.
    read();
    // Without a store, calls older than any copy a replay starts from are in every copy already,
    // once history no longer reaches the world's first step, which a fresh world replays from.
    const reach = Math.min(at, live?.t ?? at) - keep() - stepMs;
    if (store === undefined && reach > startAt) {
      let n = 0;
      while (n < log.length && (log[n] as Entry).at < reach) n++;
      if (n > 0) log.splice(0, n);
    }
    authored.hold(at);
    // The frame after logged the holds as they stood before the calls the tape has made again.
    const after = first === undefined ? undefined : frames.list[frames.list.indexOf(first) + 1];
    if (after !== undefined) authored.adopt(after.holds, at);
    heldAt = at;
    if (history !== undefined) frames.hold(seq, at, authored.holding, m.timestamp);
    // Last, since a store's write can throw, which leaves only the paging for the next frame.
    frames.forgetBefore(at - keep(), store?.page);
    frames.forget(at - keep(), store?.page);
    frames.forgetHolds(at - keep(), store?.page);
    if (history !== undefined) frames.forgetPaused(at, m.timestamp, seq, store?.page);
  };

  return {
    mix: m,
    role: ROLE,
    body(desc, ...colliders) {
      const open = admits(true);
      const cueId = (m as { readonly nextId?: number }).nextId;
      const again = replaying() && cueId !== undefined ? bySimulated.get(cueId) : undefined;
      const body = again ?? newBody();
      const add = adding(
        body.key,
        snapshotBody(desc),
        colliders.map((collider) => snapshot(collider)),
      );
      (body as { simulated: Handle<object> }).simulated = m.cue({
        patch: simulated,
        subjects: [body],
        role: ROLE,
        ...(weight === undefined ? {} : { weight }),
      });
      bySimulated.set(body.simulated.id, body);
      if (!open) return body;
      // After the cue, which can throw, so a body nobody was given is not in the world.
      const given = (desc as { userData?: unknown }).userData;
      if (given !== undefined) userData.set(body.key, given);
      call('add body', add);
      bodies.set(body.key, body);
      return body;
    },
    sync(t) {
      if (transport !== undefined)
        throw new Error(
          'blits-rapier: this physics plays on a transport: sync the transport, then call step()',
        );
      m.sync(t);
      step();
    },
    step,
    world: () => {
      if (closed) return undefined;
      fresh();
      return live === undefined ? undefined : worlds.of(live);
    },
    close() {
      if (closed) return;
      m.close();
      closed = true;
      worlds.free();
      live = seen = undefined;
      frames.clear();
      log.length = 0;
      unseek();
      unobserve?.();
      bodies.clear();
      userData.clear();
      if (m.tape === undefined) bySimulated.clear();
      authored.clear();
      if (store !== undefined) paging.get(store)?.delete(frames);
    },
  };
}
