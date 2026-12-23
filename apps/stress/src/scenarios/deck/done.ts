import type { Handle } from '@msb235/blits';
import type { Finding } from '@stress/scenario';

/** Frames a voice may be `done` before its promise must have resolved. */
const GRACE = 60;

/** A handle's current `done` promise. A replacement starts a record, and a grace window, of its own. */
interface Completion {
  promise: Promise<void>;
  /** The frame the voice was first seen `done` with this promise; unset while it is not. */
  since: number | undefined;
  resolved: boolean;
  /** Resolved before its voice was `done`, and flagged as that. */
  early: boolean;
}

/**
 * Counts each handle's `done` resolutions as promises settle. A handle may resolve again only after
 * a seek back has revived it; resolving before the voice is done, resolving while still resolved,
 * or staying resolved after the voice is live again, is a fail. The host must yield between frames
 * for the `.then` handlers to run.
 */
export function doneWatch<I>(handles: readonly Handle<I>[]) {
  const current = new Map<number, Completion>();
  const standing = new Set<number>();
  const flagged = new Set<string>();
  const found: Finding[] = [];
  let resolutions = 0;
  let renewed = 0;
  let frame = 0;

  function flag(key: string, f: number, what: string): void {
    if (flagged.has(key)) return;
    flagged.add(key);
    found.push({ kind: 'fail', at: f, what });
  }

  function hook(h: Handle<I>): Completion {
    const promise = h.done;
    const known = current.get(h.id);
    if (known?.promise === promise) return known;
    if (known) renewed++;
    const c: Completion = { promise, since: undefined, resolved: false, early: false };
    current.set(h.id, c);
    promise.then(() => {
      c.resolved = true;
      resolutions++;
      // A seek back can revive the voice, with a new promise, before this runs.
      if (h.state !== 'done' && h.done === promise) {
        c.early = true;
        flag(
          `early${h.id}`,
          frame,
          `voice ${h.id} resolved its done while still ${h.state}, before it was done`,
        );
      }
      if (standing.has(h.id)) {
        flag(
          `twice${h.id}`,
          frame,
          `voice ${h.id} resolved done a second time without a seek back reviving it`,
        );
      }
      standing.add(h.id);
    });
    return c;
  }

  /** Looks at every handle after frame `f`'s sync. */
  function scan(f: number): void {
    frame = f;
    for (const h of handles) {
      const c = hook(h);
      const state = h.state;
      if (state === 'done') {
        c.early = false;
        c.since ??= f;
        if (f - c.since > GRACE && !c.resolved) {
          flag(
            `late${h.id}`,
            f,
            `voice ${h.id} has been done for ${f - c.since} frames and its done never resolved`,
          );
        }
        continue;
      }
      c.since = undefined;
      if (!c.resolved) standing.delete(h.id);
      else if (!c.early) {
        flag(
          `stale${h.id}`,
          f,
          `voice ${h.id} is ${state} again after a seek back, but its done is still resolved`,
        );
      }
    }
  }

  /** Whether a voice is done with its promise unresolved and its grace window still open. */
  function outstanding(): boolean {
    for (const c of current.values()) {
      if (c.since !== undefined && !c.resolved && frame - c.since <= GRACE) return true;
    }
    return false;
  }

  return { scan, outstanding, findings: () => found, stats: () => ({ resolutions, renewed }) };
}
