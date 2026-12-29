## Peak returns zero for an all-negative signal range
- where: src/engine/mix/signals/signals.ts:151 (peak)
- scenario: Combine two decibel levels at -30 and -20 with `peak`, then feed it to `scale(peakSignal, -60, 0)` as a weight. The zero seed makes the scaled weight 1 even though the loudest input is -20 and should scale to about 0.667.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts
- size: line
- cause: zero seed for maximum
- confidence: sure

## A wrapper's first touch silently drops an unreported input change
- where: src/engine/mix/signals/signals.ts:213 (input)
- scenario: Wrap a pointer signal made with `input(read)` in a clamping `input(wrapper, [pointer])` and cue a voice at that weight. Change the pointer and call `wrapper.touch()` as permitted by its returned `Input` type, before the pointer itself has ever been touched. The wrapper has no reporters yet, so it advances the global input count without stamping either signal. A cached lane weight can keep the old pointer reading at the same mix time, though the caller reported the change.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/sleepers.ts
- size: function
- cause: wrapper touch reports only already active reporters
- confidence: sure

## A frozen voice can put the ticker to sleep during a rise
- where: src/engine/mix/signals/rests.ts:145 (still)
- scenario: Cue a constant nonzero key patch with `freeze: 'after'` and let it freeze. Start a 400 ms fade, sync halfway through, then call `rise({ over: 400 })` and sync once. The voice becomes frozen again with an active return ramp in `voice.back`. With no original fade-in and a numeric weight, `inert` returns true while that ramp is still changing the pose, so a ticker can leave the voice partly faded.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: active rise omitted from stillness check
- confidence: sure

## A resumed fade-in can put the ticker to sleep before reaching full weight
- where: src/engine/mix/signals/rests.ts:154 (still)
- scenario: Freeze a short key patch with a 400 ms fade-in. After 100 ms, start a 1,000 ms fade-out. At 500 ms, call `rise({ over: 0 })` and sync once. The rise itself is immediate, but the original fade-in resumes from about 100 ms of progress because it stalled during the fade-out. The stillness check counts the whole interval from the original start and reports the frozen voice inert, so a ticker can stop while the fade-in is still climbing.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: line
- cause: fade-in check ignores recorded stalls
- confidence: sure

## A spring inside its settle tolerance can put the ticker to sleep before moving again
- where: src/engine/mix/signals/rests.ts:159 (still)
- scenario: Run the spring from the “rechecks a spring if it moves out of its settle tolerance” test in test/values/motion/landed.test.ts under a ticker. The first probe reports the target 1 and `landed` is true, but a probe at 50 ms should give a value below 1. With a steady weight and forward clock, `still` reports true on the first frame, so the ticker can skip the later motion entirely.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: design
- cause: instantaneous tolerance used as permanent rest
- confidence: sure

## An already-landed unread subject clears another subject's landing estimate
- where: src/engine/mix/signals/rests.ts:286 (landsIn)
- scenario: Use the staggered read sequence in test/lands-in.test.ts with lanes off and a spring whose target is 1 and whose initial value is 0 for the early subject and 1 for the delayed subject. Probe both inside the delayed subject's stagger, then continue reading only the early subject. After the stagger ends while the early spring is still moving, the delayed subject's already-landed fresh stretch returns zero, so `landsIn` returns zero instead of the early spring's positive bound. The GPU-only unread path already skips landed stretches.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/rests.ts
- size: line
- cause: settled unread stretch treated as an unknown wait
- confidence: sure

## A numbered subject's pending change is masked by an unread subject's positive estimate
- where: src/engine/mix/signals/rests.ts:304 (landsIn)
- scenario: Use the 300 ms tween and 200 ms stagger from test/lands-in.test.ts with lanes off. Probe both initially, but at 200 ms read only the early subject. Queue an untimed retarget of that early subject, then ask `landsIn` before reading it again. Its numbered stretch has a pending change, so the numbered estimator returns 0. The unread delayed subject contributes 300 and the final maximum returns 300. A pending change should give 0, as the same suite requires when both subjects are numbered.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: final maximum conflates unknown time with settled time
- confidence: sure

## A multi-input touch calls wake listeners before all its signals report
- where: src/engine/mix/signals/sleepers.ts:51 (report)
- scenario: Put two host inputs on separate sleeping mixes after each has reported once. Wrap them with `input(read, [a, b])`, change both backing values, and call the wrapper's `touch()`. Have the first mix's wake listener query the second mix's `inert`. It can get true even though that same touch reported a change to the second mix's weight, because the second stamp is written only after the first mix's listeners finish. A wake listener should see the whole reported change.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/sleepers.ts
- size: function
- cause: publication interleaved with synchronous notification
- confidence: sure

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 8 findings, files read: 3 -->
