import type { Frame, Holds } from './frames.js';
import type { Dims, RapierModule, RapierWorld } from './rapier.js';

/**
 * A world as the world subject's state. A copy for history holds Rapier's snapshot and JavaScript
 * body data. `Worlds.of` rebuilds the world on first use.
 */
export interface State {
  bytes: Uint8Array | null;
  world: RapierWorld | null;
  /** The values held by a snapshot, including explicitly unset values. Store records omit them. */
  userData?: ReadonlyMap<number, unknown> | undefined;
  /** Each present body's Rapier handle, by its key. */
  handles: Map<number, number>;
  /** The mix time of the last step, NaN before the first. */
  t: number;
}

/**
 * Something done to the world at a mix time, applied by whichever step reaches it, on every
 * replay. `seq` is the frame the host made the call in.
 */
export type Entry = { at: number; seq: number; key: number } & (
  | { kind: 'add'; desc: unknown; colliders: readonly unknown[] }
  | { kind: 'drop' }
  | { kind: 'impulse'; v: readonly number[] }
);

/**
 * The worlds a physics has made, which Rapier keeps outside JavaScript's memory until freed. Each
 * state holding one is listed here till its world is freed or packed back into a snapshot.
 */
export interface Worlds {
  /** A state holding a new, empty world. */
  create(gravity: unknown): State;
  /**
   * The state's world, rebuilt from its snapshot where it has none yet. Rebuilding one puts every
   * other world but `keep`'s live one back into a snapshot, so a projection read again and again
   * holds no more than one world beside the live one.
   */
  of(state: State): RapierWorld;
  /** Puts every world but `live`'s back into a snapshot and frees it; a later `of` rebuilds it. */
  keep(live: State | undefined): void;
  /** Frees every world; a state it held one in can no longer be read. */
  free(): void;
}

/**
 * Makes a `Worlds` from Rapier's module. `userData` is what each body's description gave, by the
 * body's key: a snapshot leaves it out, so a world rebuilt from one is given it again.
 */
export function createWorlds(
  rapier: RapierModule,
  userData: ReadonlyMap<number, unknown> = new Map(),
): Worlds {
  const holding = new Set<State>();
  let current: State | undefined;
  const shelve = (s: State) => {
    if (s.world !== null) {
      s.userData = bodyData(s, s.world);
      s.bytes = s.world.takeSnapshot();
      s.world.free();
      s.world = null;
    }
    holding.delete(s);
  };
  return {
    create(gravity) {
      const world = new rapier.World(gravity as never);
      const state: State = { bytes: null, world, handles: new Map(), t: Number.NaN };
      holding.add(state);
      return state;
    },
    of(state) {
      if (state.world === null) {
        for (const s of holding) if (s !== current) shelve(s);
        state.world = rapier.World.restoreSnapshot(state.bytes as Uint8Array);
        state.bytes = null;
        holding.add(state);
        const data = state.userData ?? userData;
        if (data.size > 0)
          for (const [key, handle] of state.handles)
            if (data.has(key)) state.world.getRigidBody(handle).userData = data.get(key);
      }
      return state.world;
    },
    keep(live) {
      current = live;
      for (const s of holding) if (s !== live) shelve(s);
    },
    free() {
      current = undefined;
      for (const s of holding) {
        s.world?.free();
        s.world = null;
      }
      holding.clear();
    },
  };
}

function bodyData(state: State, world: RapierWorld): ReadonlyMap<number, unknown> {
  const data = new Map<number, unknown>();
  for (const [key, handle] of state.handles) data.set(key, world.getRigidBody(handle).userData);
  return data;
}

/** A snapshot of the world with each body's user data retained by reference. */
export function copy(state: State): State {
  return {
    bytes: state.world === null ? state.bytes : state.world.takeSnapshot(),
    world: null,
    userData: state.world === null ? state.userData : bodyData(state, state.world),
    handles: new Map(state.handles),
    t: state.t,
  };
}

/** The state as plain data, for a history store: the snapshot as base64 and the handles as pairs. */
export function pack(state: State): unknown {
  const bytes = state.world === null ? state.bytes : state.world.takeSnapshot();
  let text = '';
  // In chunks: a spread of a large snapshot overflows the call stack.
  for (let i = 0; i < (bytes?.length ?? 0); i += 0x8000)
    text += String.fromCharCode(...(bytes as Uint8Array).subarray(i, i + 0x8000));
  return {
    bytes: btoa(text),
    handles: [...state.handles],
    t: Number.isNaN(state.t) ? null : state.t,
  };
}

/** A state from what `pack` made, its world left to `worldOf` to rebuild. */
export function unpack(data: unknown): State {
  const d = data as { bytes: string; handles: [number, number][]; t: number | null };
  const text = atob(d.bytes);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return { bytes, world: null, handles: new Map(d.handles), t: d.t ?? Number.NaN };
}

/** Puts `entry` into `log` after every entry at or before its time. */
export function insert(log: Entry[], entry: Entry): void {
  let i = log.length;
  while (i > 0 && (log[i - 1] as Entry).at > entry.at) i--;
  log.splice(i, 0, entry);
}

const applied = new WeakMap<State, Set<Entry>>();
const placed = new WeakMap<State, Map<number, Holds[number]>>();

export function finish(state: State, to: number): void {
  state.t = to;
  applied.delete(state);
  placed.delete(state);
}

/**
 * Applies the entries a step from the state's time to `to` passes: those at or after the state's
 * time and before `to`, or every one before `to` on a state never stepped. An entry logged at the
 * time the world last stepped to applies on the step after. Both ends are taken `slack` early: a
 * replayed step's times can differ from the first pass's by rounding. Steps taking the same
 * `slack` take each entry once.
 */
export function applyLog(
  state: State,
  world: RapierWorld,
  log: readonly Entry[],
  to: number,
  slack: number,
  dims: Dims,
): void {
  const from = state.t - slack;
  const done = applied.get(state) ?? new Set<Entry>();
  applied.set(state, done);
  for (const e of log) {
    if (e.at >= to - slack) break;
    if (e.at < from || done.has(e)) continue;
    const handle = state.handles.get(e.key);
    if (e.kind === 'add' && handle === undefined) {
      const body = world.createRigidBody(e.desc as never);
      try {
        for (const c of e.colliders) world.createCollider(c as never, body as never);
      } catch (err) {
        // Half made, the body has no key to be dropped by, and a retry would make another.
        world.removeRigidBody(body as never);
        throw err;
      }
      state.handles.set(e.key, body.handle);
    } else if (e.kind === 'drop' && handle !== undefined) {
      world.removeRigidBody(world.getRigidBody(handle) as never);
      state.handles.delete(e.key);
    } else if (e.kind === 'impulse' && handle !== undefined) {
      world.getRigidBody(handle).applyImpulse(dims.vector(e.v), true);
    }
    done.add(e);
  }
}

interface Push {
  handle: number;
  values: readonly number[];
  force: boolean;
  torque: boolean;
}

const outstanding = new WeakMap<State, Push[]>();

/** Undo the components that were applied, keeping failed components for the next attempt. */
function undoPushes(world: RapierWorld, pushes: readonly Push[], dims: Dims): void {
  let failure: { error: unknown } | undefined;
  for (const push of pushes) {
    const { handle, values } = push;
    if (!push.force && !push.torque) continue;
    let body: ReturnType<RapierWorld['getRigidBody']>;
    try {
      body = world.getRigidBody(handle);
    } catch (error) {
      failure ??= { error };
      continue;
    }
    const undo = values.map((v) => -v);
    if (push.force) {
      try {
        body.addForce(dims.vector(undo), false);
        push.force = false;
      } catch (error) {
        failure ??= { error };
      }
    }
    if (push.torque) {
      try {
        dims.torque(body, dims.n === 2 ? (undo[2] ?? 0) : undo.slice(3), false);
        push.torque = false;
      } catch (error) {
        failure ??= { error };
      }
    }
  }
  if (failure !== undefined) throw failure.error;
}

/**
 * Steps the world to `to`, restoring held poses before applying impulses.
 */
export function step(
  state: State,
  world: RapierWorld,
  log: readonly Entry[],
  frame: Frame | undefined,
  to: number,
  ms: number,
  slack: number,
  dims: Dims,
): void {
  const owed = outstanding.get(state);
  if (owed !== undefined) {
    undoPushes(world, owed, dims);
    outstanding.delete(state);
  }
  world.timestep = ms / 1000;
  const holds = frame?.holds ?? {};
  const done = placed.get(state) ?? new Map<number, Holds[number]>();
  placed.set(state, done);
  const place = () => {
    for (const k in holds) {
      const h = holds[k];
      if (h === undefined || done.get(+k) === h) continue;
      const handle = state.handles.get(+k);
      if (handle === undefined) continue;
      dims.place(world.getRigidBody(handle), h.now, h.before, h.dt, h.speedAt);
      done.set(+k, h);
    }
  };
  place();
  applyLog(state, world, log, to, slack, dims);
  place();
  const goals = frame?.goals ?? {};
  for (const k in goals) {
    const handle = state.handles.get(+k);
    const g = goals[k];
    if (handle !== undefined && g !== undefined) dims.aim(world.getRigidBody(handle), g);
  }
  const pushes = frame?.pushes ?? {};
  const pushed: Push[] = [];
  let failure: { error: unknown } | undefined;
  try {
    for (const k in pushes) {
      const handle = state.handles.get(+k);
      if (handle === undefined) continue;
      const values = pushes[k] as number[];
      const body = world.getRigidBody(handle);
      body.addForce(dims.vector(values), true);
      const push = { handle, values, force: true, torque: false };
      pushed.push(push);
      dims.torque(body, dims.n === 2 ? (values[2] ?? 0) : values.slice(3));
      push.torque = true;
    }
    world.step();
    finish(state, to);
  } catch (error) {
    failure = { error };
  }
  try {
    undoPushes(world, pushed, dims);
  } catch (error) {
    outstanding.set(state, pushed);
    failure ??= { error };
  }
  if (failure !== undefined) throw failure.error;
}
