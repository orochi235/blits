## Restored hold samples never age out while the mix stays paused
- where: packages/rapier/src/frames.ts:84 (FrameLog.restore)
- scenario: Run a stored mix at rate zero long enough to page its numbered frames, then prepare an old numbered frame while the mix is still paused. Restoring the paged holds installs each sample with a host time of negative infinity. Subsequent paused syncs skip every restored sample in forgetPaused, and forgetHolds cannot remove samples at the current mix time. Repeating this during a long pause grows the in-memory hold map with archived frames beyond the configured history window.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: function
- cause: archived holds lose the host time needed for eviction
- confidence: sure

## A store load can reinstall an older copy of a branch even when it sees the replacement
- where: packages/rapier/src/frames.ts:87 (FrameLog.restore)
- scenario: Page a branch, select it, play it again with different controls between taped calls, then leave it aside and page it again under the same stable branch ID. If a prepare starts before the second page and completes after it, the wrapper can pass the first branch record from the load snapshot and the replacement from pending pages. Restore installs the first record and skips the replacement. A later branch pick uses the outdated inputs.
- evidence: read
- severity: medium
- fix: packages/rapier/src/store.ts
- size: function
- cause: first branch record wins over a later page of the same key
- confidence: likely

## Replaying a host call accumulates obsolete authored voice handles
- where: packages/rapier/src/holds.ts:97 (Authored.hold)
- scenario: On a stored mix, cue a short authored hold with body.cue inside mix.call. Seek to before the call and replay it repeatedly, then play past the hold and the in-memory history window. Each replay runs the callback and cues a fresh handle. Authored retains the obsolete handles and moves them into parked, even though another replay of that call creates a new handle again. Replaying the same call grows the registry until close.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: replay-created handles are retained as independently revivable cues
- confidence: sure

## The kinematic channel table gives the wrong blend rules for both exports
- where: packages/rapier/src/channels.ts:53 (kinematic2), packages/rapier/src/channels.ts:65 (kinematic3)
- scenario: A reader follows the kinematic channel table in packages/rapier/README.md and expects the latest of two writes to decide a door's goal or facing. With goal writers at 0 and 4 at weights 0.75 and 0.25, the exported channels instead produce 1, and facing also blends. The paragraph below the table describes the weighted mean that the exports actually implement.
- evidence: read
- severity: low
- fix: packages/rapier/README.md
- size: line
- cause: stale channel table
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/frames.ts
packages/rapier/src/holds.ts
packages/rapier/src/index.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts

<!-- done: 4 findings, files read: 6 -->
