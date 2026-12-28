import type { Event, Source } from '../protocol.js';

/**
 * What a source's panels last asked of picking on the page, and what the page has said of it since.
 * Replaced, never changed, so a panel can hold one as state.
 */
export interface Arm {
  /** The last arm on, by the panel that sent it and its number; `seq` counts the source's. */
  readonly viewer: string | null;
  readonly seq: number;
  /** Whether that arm stands, or may yet: its panel has to end it when it closes. */
  readonly owned: boolean;
  /** Whether the page has not been heard to take that arm. */
  readonly unheard: boolean;
  /** What the pick button asked for last, until the page answers it; null once the page's word stands. */
  readonly asked: boolean | null;
}

export const unarmed: Arm = { viewer: null, seq: 0, owned: false, unheard: false, asked: null };

interface Kept {
  arm: Arm;
  readonly hear: Set<(arm: Arm) => void>;
}
const kept = new WeakMap<Source, Kept>();

function of(source: Source): Kept {
  let k = kept.get(source);
  if (k === undefined) {
    k = { arm: unarmed, hear: new Set() };
    kept.set(source, k);
  }
  return k;
}

function set(source: Source, change: Partial<Arm>): void {
  const k = of(source);
  k.arm = { ...k.arm, ...change };
  for (const fn of [...k.hear]) fn(k.arm);
}

/** Calls `fn` with the source's arm as it stands and each time it changes. Returns what stops it. */
export function follow(source: Source, fn: (arm: Arm) => void): () => void {
  const { arm, hear } = of(source);
  hear.add(fn);
  fn(arm);
  return () => {
    hear.delete(fn);
  };
}

/** The pick button: arms picking for `viewer`, or turns it off whoever armed it. */
export function ask(source: Source, viewer: string, on: boolean): void {
  const was = of(source).arm;
  const seq = was.seq + 1;
  // The record first: a source in the page answers from inside `send`.
  set(
    source,
    on ? { viewer, seq, owned: true, unheard: true, asked: true } : { owned: false, asked: false },
  );
  const asked = of(source).arm;
  try {
    source.send(on ? { kind: 'arm', on, seq, viewer } : { kind: 'arm', on });
  } catch (error) {
    // Never sent, so nothing will answer it, unless the page had before it threw.
    if (of(source).arm === asked) set(source, was);
    throw error;
  }
}

/**
 * Turns picking off where `viewer` is the panel that armed it. One on another connection may have
 * armed it since, which is only known for sure on the page, so the command names whose arm it ends.
 */
export function disarm(source: Source, viewer: string): void {
  const { arm } = of(source);
  if (!arm.owned || arm.viewer !== viewer) return;
  set(source, { owned: false, asked: null });
  source.send({ kind: 'arm', on: false, viewer });
}

/** A panel leaving: no one may be left to hear what is still unanswered. */
export function leave(source: Source, viewer: string): void {
  if (of(source).arm.asked !== null) set(source, { asked: null });
  disarm(source, viewer);
}

/**
 * Takes in what the page says. An event can be older than the arm or the off still on its way: one
 * that carries the last arm's `viewer` and `seq` is not, and one that carries neither is either
 * older or from an agent too old to say, so it counts for no more than it must.
 */
export function heard(source: Source, e: Extract<Event, { kind: 'arming' | 'renewed' }>): void {
  const { arm } = of(source);
  if (e.kind === 'renewed') {
    // What was unanswered may be lost. The state that follows says whether the arm stands.
    if (arm.unheard || arm.asked !== null) set(source, { unheard: false, asked: null });
    return;
  }
  const labeled = e.viewer !== undefined || e.seq !== undefined;
  const whole = e.viewer !== undefined && e.seq !== undefined;
  const last =
    (e.viewer === undefined || e.viewer === arm.viewer) &&
    (e.seq === undefined || e.seq >= arm.seq);
  const canceling = arm.asked === false;
  if (last && (e.on ? whole || arm.unheard : labeled || !arm.unheard)) {
    // An arm that is heard of after its cancel was sent is about to end.
    if (e.on)
      set(source, canceling ? { unheard: false } : { unheard: false, owned: true, asked: null });
    else set(source, { unheard: false, owned: false, asked: null });
  } else if (canceling && !arm.unheard)
    // Another's arm, or the end of one: the off sent ends whichever stands.
    set(source, { asked: null });
}
