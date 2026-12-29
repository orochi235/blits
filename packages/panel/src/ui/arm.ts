import type { Event, Source, ToggleRequest } from '../protocol.js';

interface Pending extends ToggleRequest {
  readonly kind: 'arm' | 'circles' | 'hold';
  readonly on: boolean;
  readonly teardown?: true;
}

/** The outstanding commands and teardown ownership, shared by panels of a source. */
export interface Arm {
  readonly asked: boolean | null;
  readonly circles: boolean | null;
  readonly hold: boolean | null;
  readonly owners: ReadonlySet<string>;
}

export const unarmed: Arm = { asked: null, circles: null, hold: null, owners: new Set() };

interface Kept {
  arm: Arm;
  seq: number;
  pending: Pending[];
  /** The last arm-on sent by each viewer still attached, for restoration on renewal. */
  readonly sentOn: Map<string, number>;
  confirmed: string | undefined;
  on: boolean;
  mix: number | null;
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
      on: false,
      mix: null,
      seen: new WeakSet(),
      hear: new Set(),
    };
    kept.set(source, state);
  }
  return state;
}

function publish(k: Kept): void {
  const owners = new Set<string>();
  if (k.confirmed !== undefined && k.sentOn.has(k.confirmed)) owners.add(k.confirmed);
  let owner = k.confirmed;
  let on = k.on;
  let asked: boolean | null = null;
  let circles: boolean | null = null;
  let hold: boolean | null = null;
  for (const p of k.pending) {
    if (p.kind === 'arm') {
      if (p.on) {
        on = true;
        owner = p.viewer;
        owners.add(p.viewer);
      } else if (p.teardown) {
        if (owner === p.viewer) {
          owner = undefined;
          on = false;
        }
        owners.delete(p.viewer);
      } else {
        owner = undefined;
        on = false;
      }
      asked = on;
    } else if (p.kind === 'circles') circles = p.on;
    else hold = p.on;
  }
  if (
    asked === k.arm.asked &&
    circles === k.arm.circles &&
    hold === k.arm.hold &&
    owners.size === k.arm.owners.size &&
    [...owners].every((v) => k.arm.owners.has(v))
  )
    return;
  k.arm = { asked, circles, hold, owners };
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
    k.pending.some((p) => p.teardown && p.viewer === viewer) &&
    (k.confirmed === viewer ||
      k.pending.some((p) => p.kind === 'arm' && p.on && p.viewer === viewer));
  if (!k.arm.owners.has(viewer) && !retry) return;
  const seq = ++k.seq;
  const pending: Pending = { kind: 'arm', on: false, teardown: true, viewer, seq };
  k.pending.push(pending);
  publish(k);
  try {
    source.send({ kind: 'arm', on: false, viewer, request: { viewer, seq } });
  } catch (error) {
    if (k.pending.includes(pending)) {
      k.pending = k.pending.filter((p) => p !== pending);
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
    k.sentOn.delete(viewer);
    k.pending = k.pending.filter((p) => p.kind !== 'hold' || p.viewer !== viewer);
    publish(k);
  }
}

export function heard(
  source: Source,
  e: Extract<Event, { kind: 'arming' | 'circles' | 'renewed' | 'picked' | 'hold' }>,
): void {
  const k = of(source);
  // The same event goes to every panel, and a newly attached wire subscriber can get a replay.
  if (k.seen.has(e)) return;
  k.seen.add(e);
  if (e.kind === 'renewed') {
    k.pending = [];
    k.confirmed = undefined;
    k.on = false;
    k.mix = null;
    publish(k);
    return;
  }

  if (e.kind === 'picked') {
    if (e.mix !== k.mix) {
      k.mix = e.mix;
      k.pending = k.pending.filter((p) => p.kind !== 'hold');
      publish(k);
    }
    return;
  }
  if (e.kind === 'hold' && e.answer === null) return;
  const kind = e.kind === 'arming' ? 'arm' : e.kind;
  const ack = e.answer;
  const first = k.pending.find((p) => p.kind === kind);
  const legacyMatch =
    // A legacy hold reading cannot distinguish a refusal from an unchanged clock.
    e.kind === 'hold' ||
    (first?.on === e.on &&
    (e.kind !== 'arming' ||
      !e.on ||
      ((e.viewer === undefined || e.viewer === first.viewer) &&
        (e.seq === undefined || e.seq === first.seq))));
  const matched =
    ack === undefined
      ? legacyMatch
        ? first
        : undefined
      : k.pending.find((p) => p.kind === kind && p.viewer === ack.viewer && p.seq === ack.seq);
  if (matched !== undefined)
    k.pending = k.pending.filter((p) =>
      ack === undefined ? p !== matched : p.kind !== kind || p.seq > matched.seq,
    );

  if (e.kind === 'arming') {
    k.on = e.on;
    k.confirmed = e.on ? (e.viewer ?? matched?.viewer ?? k.confirmed) : undefined;
  }
  publish(k);
}
