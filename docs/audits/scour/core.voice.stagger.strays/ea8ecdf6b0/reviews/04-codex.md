## Projecting a revival resets a motion run that another voice kept playing
- where: src/engine/voice/stagger/strays.ts:359 (changeAhead)
- scenario: On a taped mix with lanes off, cue the same tween twice over subject A and let a retarget move it away from its initial trajectory. Fade A out of the second voice with over: 0, then retarget A again. Live, the first voice keeps reaching A, so part preserves the shared run and the second retarget revives the second voice without resetting that run. Seek back to before the second retarget and project through it. The copy unconditionally installs a fresh run for the whole patch and subject, so both voices retarget from the initial trajectory instead of the preserved one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice revival treated as patch run release
- confidence: sure

## An as-yet unwoken projected retarget loses the unclamped stagger time
- where: src/engine/voice/stagger/strays.ts:333 (changeAhead)
- scenario: Let a taped mix become inert after its visible subjects settle. Retarget an as-yet-unseen subject whose stagger ends 100 ms after the call. Project through the taped call on a path with no recorded wake, with the projected wake 150 ms after the call. Live wake arithmetic adds 150 ms to the original subject time of -100 ms and clamps the result to zero if needed, so the change lands at subject time 50. The tape change carries only the clamped firstAt of zero, so the projected wake puts it at 150.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: sleep replay payload drops firstUnclamped
- confidence: likely

## A projected revived run can apply a sleeping set before its recorded wake
- where: src/engine/voice/stagger/strays.ts:391 (changeAhead)
- scenario: Hold a tween's voice clock still, fade A out immediately, and let the mix become inert. Call an untimed set on A and later sync to wake the mix. Seek before the set and project to a mix time between the call and wake. The revived run queues the set in aheadRuns, which sampleAheadRun applies as soon as the held subject time equals the set's landing time. The sleep filter only visits transport.ahead, so the projection shows the new value before the recorded wake.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/then.ts
- size: design
- cause: revived projection runs bypass recorded wake filtering
- confidence: likely

## An untimed write calls a named voice's stagger callback on an excluded subject
- where: src/engine/voice/stagger/strays.ts:456 (firstTime)
- scenario: Cue a tween on subjects [A] with a stagger callback that looks up the cue's configuration for its named subjects. Call tween.to(B, goal) without a time to queue a goal for B before cueing it later. changedOn falls back to the latest voice and frameOf has no frame for B. firstTime then asks delayAhead, which falls through from the named list to the callback with B. The write can throw on the missing configuration even though the documented named stagger runs once for each subject in the cue's list.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fallback timestamp ignores named membership
- confidence: sure

## Repeated writes on a held frame accumulate duplicate invalidations
- where: src/engine/voice/stagger/strays.ts:260 (unshow)
- scenario: Probe a tween subject, stop syncing while a paused editor remains interactive, and keep updating its goal from UI input. Every write to that same subject pushes the same held record onto m.unshown, even though one entry already schedules its delta to be cleared on the next frame. The array grows with the number of edits for as long as the frame stays held.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: function
- cause: invalidation queue allows duplicate records
- confidence: sure

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 2 -->
