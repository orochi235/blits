/** A mix as `refuseInRead` sees it: how many reads of it are under way. */
export interface Reader {
  readDepth: number;
  /** Whether a host call, and no read, is asking its callbacks. */
  apart: boolean;
  /** Ends a read, telling `onWake` listeners of a change made inside it. */
  endRead(): void;
}

/**
 * Throws where `mix` is being read: a callback the engine runs inside a read (a patch, easing,
 * signal, `within`, `target`, `stagger` or `reduce`) may read its mix but not change it.
 */
export function refuseInRead(mix: Reader, what: string): void {
  if (mix.readDepth > 0) throw new Error(`blits: cannot ${what} inside a patch, easing or signal`);
}

/** `fn(subject)` asked as a read of `mix`, which it may not change: a `target` or `stagger`. */
export function askIn<I, R>(mix: Reader, fn: (subject: I) => R, subject: I): R {
  const apart = mix.apart;
  if (mix.readDepth === 0) mix.apart = true;
  mix.readDepth++;
  try {
    return fn(subject);
  } finally {
    mix.apart = apart;
    mix.endRead();
  }
}

/** Runs `fn`, which may ask callbacks, as a read of every one of `mixes`, which none may change. */
export function readingEach<R>(
  mixes: readonly (Reader & { unwoken: boolean; wakeAfterRead(): void })[],
  fn: () => R,
): R {
  const apart = mixes.map((m) => {
    const was = m.apart;
    if (m.readDepth++ === 0) m.apart = true;
    return was;
  });
  try {
    return fn();
  } finally {
    mixes.forEach((m, i) => {
      m.apart = apart[i] as boolean;
      m.readDepth--;
    });
    for (const m of mixes) if (m.readDepth === 0 && m.unwoken) m.wakeAfterRead();
  }
}

/** As `refuseInRead`, for a call to a transport, which changes every mix on it. */
export function refuseInAnyRead(members: readonly Reader[], what: string): void {
  for (const m of members) refuseInRead(m, what);
}
