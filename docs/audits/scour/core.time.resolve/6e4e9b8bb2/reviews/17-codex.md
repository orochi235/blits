## A pending next anchor skips its selected announcement when a rate change moves it earlier
- where: src/engine/time/resolve.ts:259 (pickMark)
- scenario: At host 0 announce beats for host 100 and 400, then cue a follower with a next start anchor for that name. Sync to 50, set the mix rate to 0.5, then sync to host 110. The first beat now maps to mix time 75 and the mix reads 80, but the saved pick still says 100. The cutoff becomes 80 and the first beat is filtered out. The second beat wins even though an intervening sync at host 90 would have let the same follower start from the first beat.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: the cutoff uses the selected announcement's old mix time instead of its time under the current pace
- confidence: sure

## A live voice's scheduled next cut is skipped when a sync passes it
- where: src/engine/time/resolve.ts:261 (pickMark)
- scenario: Announce beats at 100 and 200 and cue a voice that starts now, loops, and has anchor.out set to the next beat. Its cut is placed at 100 while the mix is before that beat. A sync from 90 to 110 resolves placement before visiting the voice, rejects 100, and moves the cut to 200. A sync landing at 100 starts the fade there. Further announcements can keep pushing the cut away.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: the live out resolver drops an already-scheduled edge before the move can consume it
- confidence: sure

## Adding an anchor can drop a voice spec's inherited patch and options
- where: src/engine/time/anchor.ts:144 (readSpec)
- scenario: Pass cue an instance implementing VoiceSpec with a prototype get patch() that always returns the same valid patch and an own anchor: { start: 100 }. checkCue reads the patch successfully before readSpec, but readSpec spreads the instance and loses the inherited patch, so the anchored cue fails. With an own patch and an inherited option such as name, the same copy silently loses the option.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the anchored spec copy keeps only own enumerable fields
- confidence: sure

## Files read
src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 3 findings, files read: 5 -->
