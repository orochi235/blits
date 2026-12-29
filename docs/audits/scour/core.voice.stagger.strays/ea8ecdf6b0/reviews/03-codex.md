## A projected wake dates an unstarted staggered retarget too late
- where: src/engine/voice/stagger/strays.ts:336 (changeAhead)
- scenario: While a taped mix sleeps at elapsed 100, retarget an unprobed subject staggered by 500 ms. Before any live wake, seek back past the write and project through it to a wake at elapsed 600. Live wake computes max(0, 100 - 500 + 500) = 100 in subject time. The projected replay has only the clamped firstAt (0) and adds 500 to it, so it lands at subject time 500 and the goal has yet to take effect at the wake.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: line
- cause: tape drops the unclamped first time
- confidence: sure

## A projected revival resets a run another voice kept playing
- where: src/engine/voice/stagger/strays.ts:359 (changeAhead)
- scenario: Cue two voices sharing one tween and reaching the same subject. Set the subject to 50, fade it out of the newer voice, let the fade finish, and retarget through the patch. The live part keeps the run at 50 because the older voice still reaches it. Seek back before the fade and project across the retarget. The copy starts from the tween's original run, so the retarget interpolates from the original value instead of 50. The fresh run also takes precedence when the older voice samples the patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projection treats every revival as a motion release
- confidence: sure

## Dropping a subject scans the peak number of patches ever held at once
- where: src/engine/voice/stagger/stray-subjects.ts:31 ([Symbol.iterator])
- scenario: A long-lived mix cues and retires a large batch of temporary patches, and the host releases the patches. Even after collection and finalization, each later Mix.drop scans all the slots the batch ever occupied through dropFromPlayed. The registry keeps its slot and free-list storage sized to that historical peak even when only a single patch still lives.
- evidence: read
- severity: low
- fix:
- size: design
- cause: iteration and storage track an unreclaimed slot high-water mark
- confidence: sure

## A projected revival can apply a sleeping set before its recorded wake
- where: src/engine/voice/stagger/strays.ts:392 (changeAhead)
- scenario: Fade a subject out of a tween whose voice clock is paused, then let the mix go inert. Call an untimed set to bring the subject back, and record a later sync that wakes the mix while the voice's elapsed stays fixed. Seek back before the set and project to a mix time between the write and wake. The set's recorded landing time already equals the paused subject time, so the fresh-run sampler applies it even though the write is still asleep. The ordinary ahead list has a wake-time filter, but the fresh-run list bypasses it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/then.ts
- size: function
- cause: wake filtering skips projected fresh runs
- confidence: likely

## Projected drop misses runs held only by retired patches
- where: src/engine/voice/stagger/strays.ts:40 (dropFromPlayed)
- scenario: On a taped mix, play a tween on a subject and retire its only voice while keeping the patch for reuse. Save a frame after retirement, then drop the subject. Seek back to the saved frame and project across the drop. Live drop finds the retained run through played. The projected copy is a different mixer key and has no active or retained gone voice to visit once that voice has expired, so it skips the run and silently accepts the drop. The documented read-ahead behavior is to refuse a drop of a subject a motion patch still holds.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: played-patch registry is keyed only by the original mixer
- confidence: likely

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 2 -->
