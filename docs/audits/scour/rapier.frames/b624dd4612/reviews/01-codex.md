## Authored voices from unreachable futures stay tracked forever
- where: packages/rapier/src/holds.ts:88 (Authored.hold)
- scenario: With in-memory history, cue an authored voice, seek to a frame before its cue, and make a different host call to leave the old branch aside. The mix removes the voice and sets its handle to pending for tape replay. Advance until the tape prunes past the fork. The cue is no longer reachable, but hold keeps the pending handle and checks it on every frame. Repeating the sequence grows the per-body voice list and frame cost without bound.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: detached pending handles are treated as live forever
- confidence: sure

## Changing a held pose while paused changes its calculated release speed
- where: packages/rapier/src/holds.ts:126 (Authored.hold)
- scenario: Move a held 2D body from x=0 to x=1 over a frame. Pause at x=1, change the authored position to x=10, and sync at the same mix time. The hold keeps the old before pose and dt but replaces now with x=10, so Rapier computes ten times the prior linear speed on the next step. The paused pose change should preserve the previous hold speed.
- evidence: read
- severity: medium
- fix: packages/rapier/src/rapier.ts
- size: function
- cause: same-time sample changes one velocity endpoint
- confidence: sure

## A frame on the tolerance boundary masks a frame at the requested time
- where: packages/rapier/src/frames.ts:72 (FrameLog.has)
- scenario: With frames at 0 and 1, call has(1, 1). The lookup picks the frame at 0 and the strict comparison rejects it, so has returns false even though there is an exact match at 1. A same-time sync can then replace the frame whose inputs the step already read.
- evidence: read
- severity: low
- size: function
- cause: inclusive lower-bound lookup with exclusive tolerance
- confidence: sure

## Paged history discards physics inputs for tape branches still reachable through the store
- where: packages/rapier/src/frames.ts:104 (FrameLog.forget)
- scenario: With a store and short in-memory history, play a branch with a nonzero control force and an impulse. Seek back, create a different branch, and play it until the fork falls outside the frame log's memory window. Prepare and seek back to the fork, then switch to the original branch. The tape still keeps the original branch, but its stashed frames were deleted without paging them. The frame that replays the impulse reads current control inputs instead of those recorded on the selected branch.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, packages/rapier/src/store.ts
- size: design
- cause: branch eviction uses the memory horizon for a store-backed tape
- confidence: sure

## Branches with the same first call time share one physics frame-log key
- where: packages/rapier/src/frames.ts:84 (FrameLog.stash)
- scenario: Play past an impulse, seek back before it, and issue a different impulse at the same host timestamp on the new branch. Both branches can have the same preceding call and first call timestamps. Their frame suffixes therefore share one key, and switching between them can fail to detect the switch or overwrite a stashed suffix. The selected branch should read its own recorded pushes, holds, and goals.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, packages/rapier/src/tape.ts
- size: design
- cause: timestamps used as branch identity
- confidence: sure

## Files read

packages/rapier/src/frames.ts
packages/rapier/src/holds.ts

<!-- done: 5 findings, files read: 2 -->
