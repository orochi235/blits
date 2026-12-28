import type { Mix, Sent } from '@msb235/blits';

/** A burst a patch sent, routed to an attachment for its subject and not yet emitted. */
export interface Routed {
  count: number;
  /** Mix time when it was sent. */
  timestamp: number;
  /** The frame it was drained in, which stands for the one it was sent in. */
  frame: number;
}

/** A driver's attachments, each with the bursts its next emission takes. */
type Attached = ReadonlyMap<unknown, { inbox: Routed[] }>;

/** The drivers taking one tag of a mix. */
interface Route {
  drivers: Set<Attached>;
  /** Stops listening for seeks; undefined until a burst is routed. */
  unseek: (() => void) | undefined;
}

const routes = new WeakMap<object, Map<string, Route>>();

/** Drivers register only while they have an attachment eligible for that tag. */
export function register(mix: object, tag: string, driver: Attached): void {
  let tags = routes.get(mix);
  if (tags === undefined) {
    tags = new Map();
    routes.set(mix, tags);
  }
  let route = tags.get(tag);
  if (route === undefined) {
    route = { drivers: new Set(), unseek: undefined };
    tags.set(tag, route);
  }
  route.drivers.add(driver);
}

export function unregister(mix: object, tag: string, driver: Attached): void {
  const tags = routes.get(mix);
  const route = tags?.get(tag);
  if (route?.drivers.delete(driver) && route.drivers.size === 0) {
    route.unseek?.();
    tags?.delete(tag);
  }
  if (tags?.size === 0) routes.delete(mix);
}

export function drainers(mix: object, tag: string): ReadonlySet<Attached> | undefined {
  return routes.get(mix)?.get(tag)?.drivers;
}

/** Hands each of `sent` to every attachment for its subject, whichever driver drained it. */
export function deliver<I, O>(
  mix: Mix<I, O>,
  tag: string,
  sent: readonly Sent<I, { count?: unknown } | null>[],
): void {
  const route = routes.get(mix)?.get(tag);
  if (route === undefined) return;
  // Not at `register`: an attach inside a patch is taken, where a mix refuses a listener.
  route.unseek ??= mix.onSeek((s) => {
    if (!s.back) return;
    // As the mix keeps what is not drained yet: the tape sends the rest again.
    for (const driver of route.drivers)
      for (const b of driver.values())
        if (b.inbox.length > 0)
          b.inbox = b.inbox.filter((r) => r.timestamp <= s.at && r.frame <= s.frame);
  });
  const frame = mix.seq;
  for (const { subject, timestamp, event } of sent) {
    const count = wholeCount(event?.count);
    if (count === 0) continue;
    for (const driver of route.drivers)
      driver.get(subject)?.inbox.push({ count, timestamp, frame });
  }
}

export function wholeCount(value: unknown): number {
  if (typeof value !== 'number') return 0;
  const n = Math.floor(value);
  return n > 0 && Number.isSafeInteger(n) ? n : 0;
}
