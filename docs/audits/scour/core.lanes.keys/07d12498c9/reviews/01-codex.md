## A thrown fill can be reused as a completed fill
- where: src/engine/lanes/keys/fill.ts:61 (fillAll)
- scenario: After a successful frame, a user patch or key easing throws once during the next frame's lane fill. Catch the error and retry the probe at the same timestamp. With the version and input stamps unchanged, `Lanes.current` accepts the failed fill, and the retry can read columns that were reset and only partially folded. The retry should complete a fresh fill.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fill validity stamped before callbacks complete
- confidence: sure

## A fade that hits weight one early makes other subjects skip their fades
- where: src/engine/lanes/keys/fill.ts:244 (reset)
- scenario: A busy staggered keys lane has a 100 ms fade-in, weight 0.5, and a piecewise linear easing with points `[0, 0], [1, 0.5], [0.5, 0.75], [1, 1]` in output/phase order. When its latest subject is 50 ms into the fade and another is 75 ms in, the envelope for the latest is 1, so the earlier subject gets weight 0.5. Its own envelope is 0.5 and should give it weight 0.25.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts, src/engine/mix/hosts.ts
- size: function
- cause: eased value used as a proxy for completion
- confidence: sure

## A silent non-role keys lane still runs its easing
- where: src/engine/lanes/keys/keyfill.ts:63 (runKeys)
- scenario: A busy keys lane spans multiple subjects with its numeric weight at 0 and the voice between key stops. The fill calls the user's easing before checking weight, so an easing that throws propagates an error from a muted voice. The general and crowded paths skip evaluation at weight 0. The signal-weighted lane has the same ordering in `one`.
- evidence: read
- severity: low
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: keys evaluated before the silent-weight check
- confidence: sure

## Packed crowds retain a custom easing result across frames at the same phase
- where: src/engine/lanes/keys/keyrows.ts:139 (KeyRows.fold)
- scenario: A named subject has a keys voice paused at phase 0.5. Its custom easing is `u => u ** exponent`, with `exponent` changing from 1 to 2 between frames. The packed crowd keeps using 0.5 for its eased fraction even after a new fill. The general reader calls the easing and uses 0.25.
- evidence: read
- severity: low
- fix:
- size: function
- cause: timing cache assumes every easing is invariant
- confidence: sure

## A prime stride of two makes a busy lane alternate between resting and waking
- where: src/engine/lanes/keys/fill.ts:145 (pace)
- scenario: Keep a keys lane with 512 placed subjects and probe only the even positions each frame. The stride is 2 and the starting parity rotates every fill, so a steady 50% probe share is measured as 0% and 100% on alternating frames. The lane crosses both keys thresholds repeatedly and rewrites all 512 idle counts on every transition.
- evidence: read
- severity: low
- fix:
- size: line
- cause: sampling stride matches a common probe interval
- confidence: sure

## Signal evaluation can give a bounded crowd voice weight outside its bound
- where: src/engine/lanes/keys/fill.ts:208 (signalled)
- scenario: In a production mix with plotted subjects, cue a keys voice naming one subject inside its explicit `within` ball and use a signal that returns 1. Probe it there first, then move it outside and advance to another frame with the row in a busy crowd. The fill calls `signalled` with the previously probed record and gets a positive weight because this helper assumes that a bound was checked already. The general path rejects the same subject without invoking its signal.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: signal helper called without bound filtering
- confidence: sure

## A keys crowd signal sees time since the last general read instead of its last fill
- where: src/engine/lanes/keys/fill.ts:208 (signalled)
- scenario: Cue a named keys voice whose signal returns `Math.min(setting.dt / 100, 1)`, and probe the subject every 16 ms. Once a busy crowd handles it, the helper evaluates that signal using the record's old read timestamp and leaves it unchanged. The packed and unpacked crowd paths both skip the update that `one` makes for signalled keys. The weight grows on subsequent fills instead of staying at 0.16.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: missing read stamp after a crowded keys signal
- confidence: sure

## Motion deltas lose a channel named __proto__
- where: src/engine/lanes/keys/moved.ts:38 (moved)
- scenario: Use an own numeric channel named `['__proto__']` in a mix with lanes disabled and supply a probe output object with an own data property for that channel. A scalar spring sample writes to `delta[key]` on a fresh ordinary object, so the inherited setter discards the number. The numeric channel then reads the inherited prototype instead of the sample. The motion patch's own `at` uses a computed property and creates the expected own numeric field.
- evidence: read
- severity: low
- fix:
- size: line
- cause: dynamic assignment into an object with an inherited setter
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 8 findings, files read: 4 -->
