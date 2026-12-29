## A sleeping retarget replayed before its stagger starts loses the remaining delay at wake
- where: src/engine/voice/stagger/strays.ts:336 (changeAhead)
- scenario: In a taped mix asleep at 100, retarget an unprobed subject of a still-playing motion voice whose 300 ms stagger leaves its local time at −200. Project from before the tape entry so that the change is replayed and the branch wakes at 150 without a recorded wake. Live wake clamps −200 + 50 to 0, while projected wake adds 50 to the saved, already-clamped 0. The tween begins 50 ms late in the projection. The live tape replay path likewise drops the original offset when the branch needs to calculate its own wake.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: line
- cause: the tape snapshot saves firstAt without firstUnclamped
- confidence: sure

## A revived motion can show a sleeping set before its recorded wake
- where: src/engine/voice/stagger/strays.ts:387 (changeAhead)
- scenario: Fade a subject out of a taped motion voice, park the voice at rate 0, and let the mix sleep. Set the parted subject to 20 while asleep, then sync at a later mix time to wake it. Seek to before the set and project to a time between the write and wake. The replay revives the subject and adds the set to the fresh run immediately. Its wake lands at the same local time the parked voice already reads, so the projection shows 20 while the live run would still show its fresh starting value. The recorded wake cutoff is applied to ordinary ahead changes only.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/engine/history/tape/project.ts
- size: function
- cause: the revived-run queue bypasses sleep filtering
- confidence: sure

## A projected comeback resets motion that another voice kept playing
- where: src/engine/voice/stagger/strays.ts:387 (changeAhead)
- scenario: Cue the same motion patch for the same subject on two mixes, with the taped mix cue last so its voice receives a retarget after parting. Set the subject to 50, fade it out of that last voice, and then retarget it to 100. Live parting preserves the run because the other voice still reaches the subject. The retarget brings the parted voice back and continues from 50. Project across the same fade and retarget from before both, and the revival forces a fresh run that starts from the patch's original value.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: every revival is assumed to follow a motion release
- confidence: sure

## Dropping a subject leaves sleeping motion writes holding it until another sync
- where: src/engine/voice/stagger/strays.ts:170 (motionOwner.doze)
- scenario: In a mix without history, use a general motion voice with an object subject. Let the mix become inert, retarget the subject without an explicit time, then call `mix.drop(subject)` during teardown and stop syncing while retaining the mix. The drop releases the run, but the queued wake still strongly holds the subject and change. Repeated writes before the drop leave every entry in the queue, even though none can wake a released run.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: function
- cause: subject teardown leaves queued motion wakes intact
- confidence: sure

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts
<!-- done: 4 findings, files read: 2 -->
