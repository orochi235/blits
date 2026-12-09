## The public fade contract promises a subject fade that the implementation ignores
- where: src/engine/voice/fade.ts:49 (fadeVoice)
- scenario: Start a one-second fade on a voice reaching A and B, then call `fade({ subject: A, over: 0 })` during it. A continues along the whole-voice ramp. The public `Handle.fade` contract says a subject fade can still start during a whole-voice fade, while the focused test explicitly expects the call to do nothing.
- evidence: read
- severity: medium
- fix: src/types/voice.ts
- size: line
- cause: the handle documentation describes the old dispatch behavior
- confidence: sure

## Scheduling a fade before the first sync can retire a pending voice early
- where: src/engine/voice/fade.ts:440 (fadeAt)
- scenario: Cue a voice with `start: 500` before the first sync, call `fade({ at: 100, over: 0 })`, then sync at 0. `nowFor` substitutes the voice's future start for the unset mix clock, so the fade is treated as already due and the handle is already done. It should remain pending through the sync at 0 and retire at mix time 100. A `rise()` before 100 should also be able to cancel it.
- evidence: read
- severity: medium
- size: function
- cause: the voice's start substitutes for current mix time in an explicit scheduling decision
- confidence: sure

## Read-ahead replacement can borrow speed from a subject whose fade has finished
- where: src/engine/voice/replaces.ts:50 (replace)
- scenario: With taped history, play a tagged spring on A and B, fade A out over 100 ms, and cue a fresh replacement spring on A after that fade completes. Seek to a frame during the ramp and project beyond the replacement cue. Live playback finishes the ramp and excludes the old voice on A before lending. Read ahead leaves finished ramps in `parts`, and the lender test checks `parted` but does not check an elapsed ramp. The projected replacement can therefore start with the old spring's velocity, whereas live playback starts with only its own velocity.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts, src/engine/mix/move.ts
- size: function
- cause: projected ramp completion is missing from lender eligibility
- confidence: likely

## A probe from a drop wake listener can leave the subject permanently unlinked
- where: src/engine/voice/drop.ts:57 (drop)
- scenario: With lanes off, fade A out of a looping voice with `over: 0`, sync, and register an `onWake` listener that probes A. Now call `drop(A)`. The listener runs after the chain has been removed but before the voice's `parted` entry has been removed. Its probe builds a current chain omitting the voice. The rest of the drop clears the entry without invalidating that new chain, so later probes keep omitting the voice until an unrelated relink. A drop is supposed to let the voice meet A afresh.
- evidence: read
- severity: medium
- size: function
- cause: synchronous wake notification runs midway through teardown
- confidence: sure

## Fade options accept a deadline or time on paths that discard it
- where: src/engine/voice/fade.ts:48 (fadeVoice)
- scenario: A caller can pass a variable such as `{ subject: a, at: 1000, over: 0 }` to `fade`, since it structurally satisfies `SubjectFade`. The subject leaves immediately. Likewise `fade({ deadline: 1000 })` typechecks and may end immediately, although a deadline only has meaning for a fade at rest. The declarations should reject these combinations.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: fade variants fail to exclude controls belonging to other variants
- confidence: sure

## Sampling an unprobed donor can make a shared replacement patch miss its loan
- where: src/engine/voice/replaces.ts:50 (replace)
- scenario: Immediately after syncing, cue a spring with initial velocity 100 for A and tag it `move`. In the same frame, before probing, cue the very same spring instance again for A with `replaces: 'move'`. The freshness check passes because A has no run yet. Reading the unframed donor creates its run at velocity 100, then `lend` supplies the extra 100 only to runs created afterward. The replacement uses the already-created run at 100 instead of starting at 200.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: the lender read allocates a run between validation and loan installation
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 6 findings, files read: 3 -->
