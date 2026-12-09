/** Effects of a forward seek that must wait until all of its moves succeed. */
export class SeekEffects {
  private readonly commit: (() => void)[] = [];
  private readonly cancel: (() => void)[] = [];

  defer(commit: () => void, cancel?: () => void): void {
    this.commit.push(commit);
    if (cancel !== undefined) this.cancel.push(cancel);
  }

  finish(succeeded: boolean): void {
    for (const effect of succeeded ? this.commit : this.cancel) effect();
  }
}
