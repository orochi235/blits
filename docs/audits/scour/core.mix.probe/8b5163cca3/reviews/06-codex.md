## A role-only probe can record a live pose through a nested callback
- where: src/engine/mix/probe.ts:24 (probe)
- scenario: On a mix with lanes disabled, cue a role patch for a camera subject that samples a separate lead subject with `m.probe(lead)`, as the follower patch in test/callbacks.test.ts does. Host-probe the lead at 0 ms, advance its linear animation to 100 ms, read only the camera's role, then replace the lead with a `from: 'current'` voice. The role patch runs on the copy, but its call to the live mix runs with no active sending subject for that mix. The lead read is classified as a regular nested read and publishes its pose, so the new voice can leave from the lead's 100 ms pose instead of its earlier host-probed pose. The role read is documented to leave the live mix's retarget history alone.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/mix/aside.ts
- size: function
- cause: live reads nested under a role projection lack the side-read marker
- confidence: sure

## A held probe can keep the weight a signal read before its patch stepped
- where: src/engine/mix/held-poses.ts:106 (keepable)
- scenario: With a 100 ms grid and lanes disabled, cue a function patch whose step increments its state counter and whose clock-driven weight signal reads that counter through `setting.state`. Use weight 1 before the first increment and 0.5 afterward, with a constant delta of 10. At the first frame that steps the counter, the fold weighs the voice before running the step and returns 10. While the grid still holds, a pull weighs the already-stepped record at 0.5 and returns 5 without stepping again, whereas a probe keeps returning the cached 10. The grid promises to reuse the pose at that rounded time, but the two normal read paths disagree about it.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/contribution.ts
- size: function
- cause: pose cache eligibility ignores weight signals that read state advanced during the fold
- confidence: sure

## A retired motion handle hides history that its patch still has for the subject
- where: src/engine/mix/hosts.ts:437 (handleHost.read)
- scenario: Follow the motion test in test/values/motion/motion.test.ts that plays one spring on two disjoint named subjects through two voices. Probe both, retire A's voice, and keep B's voice on. The test verifies that the spring's own explicit-time read for A remains defined until A is dropped. A caller using the retired A handle's `read('a', 66)` gets undefined even while the spring has the sample. The handle allows an explicit-time read after a motion leaves and documents its answer in terms of the patch's own read.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: retired handle requires a second active voice to reach the same subject
- confidence: sure

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/touch.ts

<!-- done: 3 findings, files read: 7 -->
