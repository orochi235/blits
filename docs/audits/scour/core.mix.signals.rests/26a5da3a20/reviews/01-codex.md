## A known subject's pending motion change loses priority to an unread subject's wait
- where: src/engine/mix/signals/rests.ts:304 (landsIn)
- scenario: Use the staggered tween in test/lands-in.test.ts with a read immediately and b met before its 200 ms stagger expires. At the 200 ms frame, probe a only, then retarget a before asking the handle's landsIn. The unread b contributes 300 ms and motionLandsIn returns 0 for a's pending change. The handle returns 300 ms even though its contract gives 0 while a change is waiting.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: an unknown wait and an already landed known set share the same zero sentinel
- confidence: sure

## A multi-input report exposes only part of the change to wake listeners
- where: src/engine/mix/signals/sleepers.ts:51 (report)
- scenario: Wrap two reporting host inputs a and b in input(read, [a, b]). Let one mix sleep on a and another mix cache a blend selector using only b. Change both host values and call the wrapper's touch. In the first mix's onWake, probe the blend for a subject already read that frame. The blend sees the new global report count before b is stamped, consumes that count without invalidating its selector, and can keep returning the old blend even after touch returns. Every dependency in the report should already be marked changed when the first wake listener runs.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/sleepers.ts
- size: function
- cause: change stamps are published one dependency at a time around synchronous wake callbacks
- confidence: sure

## A frozen voice can put the ticker to sleep halfway through a rise
- where: src/engine/mix/signals/rests.ts:149 (still)
- scenario: Freeze a 100 ms keys patch after its last pose, fade it out over 400 ms, and call rise({ over: 400 }) halfway through the fade. On the next sync the voice is frozen again, outAt is Infinity, and the return envelope in voice.back is still climbing. The mix reports inert, so a ticker can leave the voice at a partial weight indefinitely instead of applying the rest of the rise.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: the stillness check ignores the active return envelope
- confidence: sure

## A nested probe can replace the host's rest stamp
- where: src/engine/mix/signals/rests.ts:91 (stampRested)
- scenario: With lanes disabled, enable rest stamps and probe b while a level weights its non-rest patch at 1. Set the level to 0 and, without syncing, probe a patch on a that calls probe(b). That nested probe can read b at zero weight. Since b's chain is complete and b is not already being read, the nested probe is not an aside and replaces the stamp for b. The host's atRest(b) now says true despite the host's own probe of b having delivered a non-rest pose in that frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: line
- cause: probe stamping checks aside status instead of whether the pose was delivered to the host
- confidence: sure

## Touching an input wrapper skips dependencies that have never reported
- where: src/engine/mix/signals/signals.ts:213 (input)
- scenario: Make a pointer input with input(readPointer), wrap it with input(clampPointer, [pointer]) as documented, and use the wrapper as a blend selector. Probe once, move the pointer, and call the wrapper's public touch for the first change. The selector can keep its prior same-frame value because reporters skips the pointer until its own touch has been called. The wrapper's touch should report the change to what the wrapper reads.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts
- size: function
- cause: wrapper touch uses the traversal for dependencies already known to report
- confidence: sure

## A resumed fade-in is treated as finished before it reaches full weight
- where: src/engine/mix/signals/rests.ts:153 (still)
- scenario: Cue a 100 ms keys patch with freeze: 'after' and a 400 ms fade-in. At 200 ms, fade out over 400 ms. At 350 ms, cancel the fade with rise({ over: 0 }), then sync at 410 ms. The frozen voice's fade-in has accumulated only 260 ms because it stood still during the 150 ms fade-out. The mix compares 410 ms of wall-clock progress against the original 400 ms and reports inert while the pose is still climbing.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: the fade-in completion check omits recorded stalls
- confidence: sure

## Opposing endpoint zeros hide motion while an owner and child both ramp
- where: src/engine/mix/signals/rests.ts:196 (runs)
- scenario: Freeze a finite keys child at its end under a normal owner running at rate 1. Stop the child's clock, then at the same mix time ramp the child from 0 to -1 and its owner from 1 to 0, both over 400 ms. Sync at that same timestamp to land the changes. The child can run backward over the next frames, but the current rate product is zero because the child starts at zero and the final product is zero because the owner ends there. No individual ramp changes sign, so the mix reports inert and a sleeping loop never shows the reverse motion.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: products at the ramp endpoints miss nonzero motion between them
- confidence: likely

## A GPU-only tween can report landed before its first dispatch
- where: src/engine/mix/signals/rests.ts:266 (onlyFolded)
- scenario: Use the production GPU-only setup in test/values/motion/gpu-engine.test.ts with a registered subject whose tween runs from 0 to 1 over 100 ms. After sync(16), ask landed or inert before the first channel read. There are no CPU motion slots and the GPU has yet to mark the dispatch in unheld, so the voice reports landed and the mix can report inert. Calling channel then dispatches a tween that still has 84 ms left, without waking a loop that already accepted the inert result.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts
- size: design
- cause: the landing scan recognizes registered subjects only after a GPU fold stamps them
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 8 findings, files read: 3 -->
