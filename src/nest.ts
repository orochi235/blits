/**
 * What a call keeps for its own length when it may run a callback, and that callback may make the
 * same call again. Module state written for a call goes here, not in a `let`: see
 * `test/owners.test.ts`.
 */

/**
 * Buffers lent for a call, a set for each call under way, so a nested one can't write over those of
 * the call around it. Give back in a `finally`.
 */
export class Loans<T> {
  private readonly sets: T[] = [];
  private readonly sizes: number[] = [];
  private depth = 0;

  /** `make` gives a set holding `n` numbers a buffer, for buffers that vary in length. */
  constructor(private readonly make: (n: number) => T) {}

  take(n = 0): T {
    const at = this.depth;
    if (at === this.sets.length || (this.sizes[at] as number) < n) {
      this.sets[at] = this.make(n);
      this.sizes[at] = n;
    }
    this.depth = at + 1;
    return this.sets[at] as T;
  }

  /** Takes back the set lent last. */
  give(): void {
    this.depth--;
  }
}

/** A value calls read without being handed it, set for the length of one call and then put back. */
export class Ambient<T> {
  constructor(public now: T) {}

  within<R>(value: T, run: () => R): R {
    const outer = this.enter(value);
    try {
      return run();
    } finally {
      this.now = outer;
    }
  }

  /**
   * Sets it and gives what it was, to put back in a `finally`: `within` for a call made too often to
   * make a closure each time.
   */
  enter(value: T): T {
    const outer = this.now;
    this.now = value;
    return outer;
  }
}
