import type { Event, Source, ToggleRequest } from '../protocol.js';

interface Pending extends ToggleRequest {
  readonly kind: 'arm' | 'circles';
  readonly on: boolean;
}

/** The outstanding commands and teardown ownership, shared by panels of a source. */
export interface Arm {
  readonly asked: boolean | null;
  readonly circles: boolean | null;
  readonly owners: ReadonlySet<string>;
}

export const unarmed: Arm = { asked: null, circles: null, owners: new Set() };

interface Kept {
  arm: Arm;
  seq: number;
  pending: Pending[];
  /** The last arm-on sent by each viewer still attached, for restoration on renewal. */
  readonly sentOn: Map<string, number>;
  confirmed: string | undefined;
  readonly closing: Map<string, number>;
  readonly seen: WeakSet<Event>;
  readonly hear: Set<(arm: Arm) => void>;
}
const kept = new WeakMap<Source, Kept>();

function of(source: Source): Kept {
  let state = kept.get(source);
  if (state === undefined) {
    state = {
      arm: unarmed,
      seq: 0,
      pending: [],
      sentOn: new Map(),
      confirmed: undefined,
      closing: new Map(),
      seen: new WeakSet(),
      hear: new Set(),
    };
    kept.set(source, state);
  }
  return state;
}

function publish(k: Kept): void {
  const owners = new Set<string>();
  if (k.confirmed !== undefined) owners.add(k.confirmed);
  let asked: boolean | null = null;
  let circles: boolean | null = null;
  for (const p of k.pending) {
    if (p.kind === 'arm') {
      asked = p.on;
      if (p.on) owners.add(p.viewer);
    } else circles = p.on;
  }
  for (const viewer of k.closing.keys()) owners.delete(viewer);
  if (
    asked === k.arm.asked &&
    circles === k.arm.circles &&
    owners.size === k.arm.owners.size &&
    [...owners].every((v) => k.arm.owners.has(v))
  )
    return;
  k.arm = { asked, circles, owners };
  for (const fn of [...k.hear]) fn(k.arm);
}

export function follow(source: Source, fn: (arm: Arm) => void): () => void {
  const k = of(source);
  k.hear.add(fn);
  fn(k.arm);
  return () => {
    k.hear.delete(fn);
  };
}

/** Record the request before sending it, since a local page can answer inside send. */
export function ask(
  source: Source,
  viewer: string,
  on: boolean,
  kind: Pending['kind'] = 'arm',
): void {
  const k = of(source);
  const seq = ++k.seq;
  const request = { viewer, seq };
  const pending = { kind, on, ...request };
  const before = k.sentOn.get(viewer);
  if (kind === 'arm' && on) k.sentOn.set(viewer, seq);
  k.pending.push(pending);
  publish(k);
  try {
    source.send(kind === 'arm' && on ? { kind, on, viewer, seq, request } : { kind, on, request });
  } catch (error) {
    if (k.pending.includes(pending)) {
      k.pending = k.pending.filter((p) => p !== pending);
      if (kind === 'arm' && on && k.sentOn.get(viewer) === seq) {
        if (before === undefined) k.sentOn.delete(viewer);
        else k.sentOn.set(viewer, before);
      }
      publish(k);
    }
    throw error;
  }
}

/** A teardown off always names the viewer, so it ends only that viewer's arm. */
export function disarm(source: Source, viewer: string, leaving = false): void {
  const k = of(source);
  // Collapse already sent its off, but unmount is the last chance if that off was lost.
  const retry =
    leaving &&
    k.closing.has(viewer) &&
    (k.confirmed === viewer ||
      k.pending.some((p) => p.kind === 'arm' && p.on && p.viewer === viewer));
  if (!k.arm.owners.has(viewer) && !retry) return;
  const seq = ++k.seq;
  k.closing.set(viewer, seq);
  publish(k);
  try {
    source.send({ kind: 'arm', on: false, viewer, request: { viewer, seq } });
  } catch (error) {
    if (k.closing.get(viewer) === seq) {
      k.closing.delete(viewer);
      publish(k);
    }
    throw error;
  }
}

export function leave(source: Source, viewer: string): void {
  const k = of(source);
  try {
    disarm(source, viewer, true);
  } finally {
    k.pending = k.pending.filter((p) => p.viewer !== viewer);
    k.sentOn.delete(viewer);
    k.closing.delete(viewer);
    if (k.confirmed === viewer) k.confirmed = undefined;
    publish(k);
  }
}

export function heard(
  source: Source,
  e: Extract<Event, { kind: 'arming' | 'circles' | 'renewed' }>,
): void {
  const k = of(source);
  // The same event goes to every panel, and a newly attached wire subscriber can get a replay.
  if (k.seen.has(e)) return;
  k.seen.add(e);
  if (e.kind === 'renewed') {
    k.pending = [];
    k.closing.clear();
    k.confirmed = undefined;
    publish(k);
    return;
  }

  const kind = e.kind === 'arming' ? 'arm' : 'circles';
  const ack = e.answer;
  const first = k.pending.find((p) => p.kind === kind);
  const legacyMatch =
    first?.on === e.on &&
    (e.kind !== 'arming' ||
      !e.on ||
      ((e.viewer === undefined || e.viewer === first.viewer) &&
        (e.seq === undefined || e.seq === first.seq)));
  const matched =
    ack === undefined
      ? legacyMatch
        ? first
        : undefined
      : k.pending.find((p) => p.kind === kind && p.viewer === ack.viewer && p.seq === ack.seq);
  if (matched !== undefined) k.pending = k.pending.filter((p) => p !== matched);

  if (e.kind === 'arming') {
    if (e.on) {
      k.confirmed =
        e.viewer !== undefined
          ? k.sentOn.has(e.viewer)
            ? e.viewer
            : undefined
          : (matched?.viewer ?? k.confirmed);
    } else {
      k.confirmed = undefined;
    }
    // A teardown answer settles that viewer's abandoned arm requests preceding the off.
    // In particular, an arm that was lost cannot make collapse send an endless series of offs.
    if (ack !== undefined && k.closing.get(ack.viewer) === ack.seq) {
      k.pending = k.pending.filter(
        (p) => p.kind !== 'arm' || p.viewer !== ack.viewer || p.seq > ack.seq,
      );
      k.closing.delete(ack.viewer);
    } else if (ack === undefined && !e.on && k.closing.size > 0) {
      k.pending = k.pending.filter(
        (p) => p.kind !== 'arm' || p.seq > (k.closing.get(p.viewer) ?? 0),
      );
      k.closing.clear();
    }
  }
  publish(k);
}
