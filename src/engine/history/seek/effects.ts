/** Effects of a forward seek that must wait until all of its moves succeed. */
export class SeekEffects {
  private readonly commit: (() => void)[] = [];
  private readonly cancel: (() => void)[] = [];

  private readonly kept = new Map<object, () => void>();

  /** Notes how `of` stands before the seek first writes to it: `save` answers how to put it back. */
  keep(of: object, save: () => () => void): void {
    if (!this.kept.has(of)) this.kept.set(of, save());
  }

  defer(commit: () => void, cancel?: () => void): void {
    this.commit.push(commit);
    if (cancel !== undefined) this.cancel.push(cancel);
  }

  finish(succeeded: boolean): void {
    for (const effect of succeeded ? this.commit : this.cancel) effect();
    if (!succeeded) for (const restore of this.kept.values()) restore();
  }
}
