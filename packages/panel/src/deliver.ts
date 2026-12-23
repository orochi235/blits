/** Throws `err` again on a microtask, so a caller telling several listeners goes on to the rest. */
export function throwLater(err: unknown): void {
  queueMicrotask(() => {
    throw err;
  });
}

/** Tells each of `listeners`; one that throws stops none after it, and `failed` hears its error. */
export function tellEach<T>(
  listeners: Iterable<T>,
  tell: (listener: T) => void,
  failed: (err: unknown, listener: T) => void = throwLater,
): void {
  for (const listener of [...listeners])
    try {
      tell(listener);
    } catch (err) {
      failed(err, listener);
    }
}
