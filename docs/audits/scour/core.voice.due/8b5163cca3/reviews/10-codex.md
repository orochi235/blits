## The every-frame queue retains voices that retire after their frame visit
- where: src/engine/voice/due.ts:35 (DueQueue.push)
- scenario: Let the last child of a finite owner finish in a mix without history. The owner is visited first and filed for the next frame, then loses its last child and retires in the same frame. Frame cleanup releases the voice and empties its Ref, but the every-frame entry holds the voice directly. If the frame loop stops on inert, the mix still retains the dead owner's patch and state indefinitely. The entry should stop retaining the voice when the mix releases it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: every-frame entries bypass the release-aware reference
- confidence: sure

## A second cue can silently change the motion channel of a first cue before either is sampled
- where: src/engine/voice/cue.ts:316 (motionChannel)
- scenario: Cue the same numeric spring into two mixes before probing either, first on an angular channel and then on a plain numeric channel of the same name. Both cues pass the compatibility check because the patch has no runs. The second cue replaces the spring's turns, so the first mix's spring from 350 degrees to 10 degrees can take the long route. Compatibility needs to account for a live cue even before it has made a run.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: channel compatibility is enforced only against existing runs
- confidence: sure

## Ramping a paused voice after seeking beyond its end can leave it live forever
- where: src/engine/voice/due.ts:264 (dueOf)
- scenario: Sync a 100 ms voice partway through, set its handle rate to 0, seek it to 150 ms, and call ramp(1, 50) before the next sync. The ramp reschedules the live voice through endsAt(), whose nextReach() returns Infinity because a forward ramp from rest cannot cross 100 ms from 150 ms. That invalidates the finite due from the seek and leaves no new entry. A subsequent sync using the queue never runs the end handling, even though a full walk would end or freeze the voice immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduling a future edge crossing for a voice already past the edge
- confidence: sure

## Projecting across a parked cue asks again for an already recorded stagger
- where: src/engine/voice/cue.ts:351 (aheadOf)
- scenario: On a taped mix, cue a voice without subjects whose stagger reads a host setting, then probe a subject while that setting gives a 50 ms delay. Seek back before the cue, change the host setting to 200 ms, and project across the cue and probe the same subject. The parked voice still has its recorded 50 ms answer, but its projection copy clears the stagger history and has no answer link to the original, so the projected probe uses 200 ms. A live replay of the cue uses the recorded 50 ms.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: parked cue copies bypass the projection stagger link
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 4 findings, files read: 3 -->
