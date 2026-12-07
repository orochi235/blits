/** Runs every teardown action and preserves the first error. */
export class Attempts {
  private failed = false;
  private first: unknown;

  run(action: () => void): void {
    try {
      action();
    } catch (error) {
      if (!this.failed) this.first = error;
      this.failed = true;
    }
  }

  rethrow(): void {
    if (this.failed) throw this.first;
  }
}
