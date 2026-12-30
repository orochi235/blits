## A wrapped input's first touch leaves a cached owner weight stale
- where: src/engine/mix/signals/signals.ts:213 (input)
- scenario: Wrap a new host input in input((subject, setting) => source(subject, setting), [source]) and use it as an owner's weight. Probe a child while the source reads 0, then set the source to 1 and call the wrapper's touch. A second probe in the same frame can reuse the owner's cached 0. The global counter advances, but reporters yields nothing because the source has never been touched. The wrapper's touch should invalidate the owner's cached weight.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: report discovery excludes inputs before their first touch
- confidence: sure

## A nested input report can overwrite a newer change stamp
- where: src/engine/mix/signals/sleepers.ts:52 (report)
- scenario: Touch a wrapper over levels A and B while a mix weighted by A sleeps. In its onWake listener, sync a separate mix with a held voice weighted by B, then call B.set(1). The separate mix records the outer touch's counter at sync. B.set stamps B with a larger counter, but the outer report resumes and overwrites it with the earlier counter. The separate mix can now say it is inert even though B changed after its sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stamping interleaved with reentrant wake listeners
- confidence: sure

## A frozen voice can put its ticker to sleep halfway through a rise
- where: src/engine/mix/signals/rests.ts:149 (still)
- scenario: Let a 100 ms patch with freeze after reach its frozen end. Fade it over 1,000 ms, then call rise over 500 ms when the fade has reached half weight. The rise clears outAt and restores the frozen state while its weight is still climbing. On the next sync, inert can return true and a sleeping ticker leaves the voice at partial weight instead of completing the rise.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: active rise omitted from the stillness test
- confidence: sure

## A fade-in resumed after a fade-out can sleep before reaching full weight
- where: src/engine/mix/signals/rests.ts:154 (still)
- scenario: Cue a 100 ms patch with freeze after and a 500 ms fade-in. At 100 ms start fading out over 1,000 ms, then at 300 ms cancel it with rise({ over: 0 }). At 550 ms the pose has received 350 ms of fade-in because the envelope subtracts the 200 ms stall. The stillness test counts all 550 ms and lets the ticker sleep while the envelope is at 70%.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fade-in stillness ignores the recorded stall intervals
- confidence: sure

## landsIn loses the pending-change result when a GPU-only subject has time left
- where: src/engine/mix/signals/rests.ts:304 (landsIn)
- scenario: Fold two subjects of a 100 ms tween on the GPU while both are moving. Schedule a future retarget for one, giving the motion a numbered run with a pending change, and leave the other GPU-only. The numbered-run calculation returns 0 because of the pending change. The fresh GPU-only calculation returns a positive estimate, and the combined result reports that estimate even though the documented answer with a pending change is 0.
- evidence: read
- severity: low
- fix: src/values/motion/landing.ts
- size: function
- cause: zero represents both an already-landed group and an unknown bound
- confidence: sure

## A spring can put its ticker to sleep before moving out of tolerance
- where: src/engine/mix/signals/rests.ts:159 (still)
- scenario: Use the spring from test/values/motion/landed.test.ts with from 0, to 1, stiffness 100, damping 0.01 and settle 1. Its first probe snaps to 1 and landed is true, but at 50 ms its speed has grown past the settle threshold and the probe is below 1. With a steady weight, inert can return true on the first frame and leave a sleeping ticker there. A spring that will leave tolerance as its clock advances still needs frames.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: instantaneous settlement treated as permanent
- confidence: sure

## A recorded negative mix rate can leave a frozen voice asleep at its end
- where: src/engine/mix/signals/rests.ts:181 (leavesEdge)
- scenario: On a mix with history and a tape, play a 100 ms patch with freeze after to 300 ms. Set m.rate = -1 inside m.call, which writes the negative pace without installing a drive. Sync a little way backward while the voice remains frozen. leavesEdge looks only at the voice and owner rates, so a voice with its default rate of 1 looks as though it will stay past its end. A ticker can stop before the mix clock reaches 100 ms and the patch starts changing again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: edge direction ignores the recorded transport pace
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 7 findings, files read: 3 -->
