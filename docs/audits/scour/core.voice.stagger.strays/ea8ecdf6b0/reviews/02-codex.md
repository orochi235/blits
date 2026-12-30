## Projecting a revival resets a motion run that another voice kept alive
- where: src/engine/voice/stagger/strays.ts:359 (changeAhead)
- scenario: Cue one tween patch on two voices that both reach the same subject, set its value to 50, and save a frame before fading the subject out of the newer voice. Once the fade completes, retarget the subject to 100. Live, the older voice still reaches the subject, so part() leaves the shared run intact and the retarget starts from 50. Seek to the saved frame and project through the retarget. changeAhead treats revival of the newer voice as revival of the patch's run and puts a fresh run in aheadRuns, so both projected voices read a tween starting from the patch's initial value instead of 50.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice revival treated as shared run release
- confidence: sure

## Seeking back across a drop does not restore a retired patch's run after its voice ages out
- where: src/engine/voice/stagger/strays.ts:40 (dropFromPlayed)
- scenario: Keep a tween patch after retiring its only voice and let that voice age out of the mix's history window. Confirm that the patch still answers an explicit-time read for its subject. Save the current frame, sync to a later frame, and drop the subject. The drop finds the patch through played and releases the run. Seek back to the saved frame while it is still in history. The patch's explicit-time read still returns undefined because seek rewinds only patches it finds through voices, so it never reverses this release.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: retained patch registry used for release but omitted from rewind
- confidence: sure

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 2 findings, files read: 2 -->
