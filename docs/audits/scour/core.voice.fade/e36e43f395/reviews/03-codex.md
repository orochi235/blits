## A second rise jumps the voice's weight
- where: src/engine/voice/fade.ts:330 (beginRise)
- scenario: With linear 100 ms ramps, fade to 0.5, rise for 10 ms to 0.6, then start a second fade. After another 20 ms the envelope is 0.64 (0.8 from each ramp). Calling rise again starts its ramp at 0.8, jumping the weight instead of reversing from 0.64.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: reversal samples only the out ramp of a composed envelope
- confidence: sure

## Raising a timed fade leaves anchor placement disabled
- where: src/engine/voice/fade.ts:327 (beginRise)
- scenario: Give a looping voice an `anchor.out`, override it with `fade({ at: futureTime, over: 100 })`, then sync to `futureTime` and call `rise()` while that fade is running. Once the rise clears `outAt`, later placement still skips the voice because `outSet` is true. The original anchor never schedules the voice's fade, even after the anchor moves.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scheduled-fade flag survives reversal of a started fade
- confidence: sure

## Subject fade changes a voice whose whole fade was already running
- where: src/engine/voice/fade.ts:31 (fadeVoice)
- scenario: Start a whole fade with a positive duration, then call `fade({ subject: s, over: 0 })` and `rise()` before it ends. The second fade forgets `s`, so the rise leaves that subject absent even though the handle contract says a fade call leaves an already fading voice as it is.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: subject dispatch bypasses the whole-fade state guard
- confidence: sure

## A NaN fade time blocks other voices' scheduled work
- where: src/engine/voice/fade.ts:367 (fadeAt)
- scenario: After the first sync, pass `fade({ at: NaN })` to a live unowned voice, for example with a time computed from a mark that has no value yet. `NaN` becomes its due time and bubbles to the heap root. The next sync stops popping the heap at that root, delaying even other voices' due starts and retirements. Rejecting the invalid time would leave the queue usable.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unchecked fade time corrupts due heap ordering
- confidence: sure

## Dropping an unprobed subject loses its in-progress fade from history
- where: src/engine/voice/drop.ts:84 (dropIn)
- scenario: With history on, give an unprobed subject a positive-duration subject fade, advance a frame, then drop it before the fade ends. Seek to a frame during the ramp and probe that subject. `leaveVoice` saved no entry because there was neither a held record nor a completed part. The probe gives the full unfaded contribution, although probing for the first time during the original ramp would give a reduced contribution.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/history/history.ts
- size: function
- cause: leaving history requires a record even when a fade exists independently
- confidence: sure

## Replaces accepts a delayed voice before the first sync
- where: src/engine/voice/replaces.ts:25 (checkReplaces)
- scenario: Before any sync, cue a tagged voice and then cue a replacing spring for the same subject with `start: 500`. Validation treats the delayed voice as starting at its cue because the start comparison uses the unsynced mix time `NaN`. The original voice is removed immediately and nothing fills the gap before 500. The equivalent start ahead after syncing is refused.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: line
- cause: future-start check compares against an uninitialized clock
- confidence: sure

## A timed fade before a pending voice's start misses its requested time
- where: src/engine/voice/fade.ts:367 (fadeAt)
- scenario: At time 0 cue a nonzero patch with `start: 500` and `freeze: 'before'`, then request `fade({ at: 100, over: 0 })`. At 100 the pending voice still contributes its frozen frame and keeps doing so until 500. Making the same fade call at time 100 takes it out immediately, even though both calls ask for the same fade time.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts, src/engine/mix/move.ts
- size: function
- cause: scheduled fades wait for a pending voice to start
- confidence: sure

## Reading back a probed frame can show a subject fade that happened after the probe
- where: src/engine/voice/fade.ts:139 (fadesAt)
- scenario: With history enabled, probe a contributing subject on a synced frame, then immediately fade it out with `over: 0`. Sync to a later frame and project exactly the first frame's time. Its strict history cut finds the record left by the after-probe fade, but `fadesAt` restores the completed part on equal sequence numbers. The projection hides a contribution the original probe showed.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/subject/subject.ts
- size: function
- cause: part restoration ignores ordering within a frame
- confidence: sure

## Files read
src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 8 findings, files read: 3 -->
