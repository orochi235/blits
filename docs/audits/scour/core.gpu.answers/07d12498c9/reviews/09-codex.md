## Changing the GPU subject list loses target answers needed by a backward seek
- where: src/gpu/answers.ts:169 (Answers.register), src/gpu/answers.ts:224 (Answers.keepPast)
- scenario: Extend the target/drop/seek sequence from test/gpu-answers.test.ts. Fold an accepted cell and save that frame, advance a frame, drop it, and fold it with the target now rejecting it. Temporarily unregister the cell while leaving another registered, then register it again and seek to the saved frame. Registration deletes the cell's saved accepted answer, so back leaves the newer rejection in known.by and the next fold still omits the cell. A drop while the cell is temporarily unregistered also skips saving its prior answer. The restored fold should use the answer that stood on the tape.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: registration lifetime used to prune tape answers
- confidence: sure

## A stagger makes a duration-zero shader's pass check reject its constant pass
- where: src/gpu/eligible.ts:172 (why)
- scenario: Cue a duration-zero shader reading pass_index over a named subject with stagger returning 0 and sample after the cue. Duration-zero shaders are supported in test/gpu-patch.test.ts. The CPU pass and blits_clock both return 0 for duration zero, but eligibility divides the positive raw clock by zero, treats Infinity as an out-of-range base pass for loop: true, and removes the channel from the GPU. The equivalent unstaggered voice stays eligible.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: base-pass range check ignores the zero-duration clock
- confidence: sure

## A later voice's callback can leave an earlier voice's GPU reach stale for the submitted frame
- where: src/gpu/answers.ts:270 (Answers.of)
- scenario: Warm the shader kernel, then cue two voices in order. The first writes 1 and rejects the cell in its target callback except while a nested probe is running. The second voice's target does a guarded probe of that cell, using the nested-probe pattern in test/gpu-answers.test.ts. Eligibility first caches the earlier voice's rejection. The later callback then makes the CPU accept and meet the cell for the earlier voice. Preparation reuses the cached rejection under the same checkCandidates epoch and submits a row omitting the earlier voice's 1. Install sees the CPU acceptance only after dispatch. The fold and CPU should both use the meeting made by the nested probe.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: candidate validity spans callbacks for other voices
- confidence: sure

## Opposite angles from shader patches bypass the role's weight-tie check
- where: src/gpu/eligible.ts:337 (meetingsOf)
- scenario: Use the held shader from test/gpu/angle.gpu.ts twice in one role, at 0 and 180 degrees, with weights 0.5 and 0.50000001 respectively. These are the weights already tested for opposite keys in test/gpu-eligible.test.ts. The CPU treats the weights as unequal and travels from the heavier -180-degree member toward 0 along the negative arc, giving about +90 degrees after wrapping. The GPU rounds both weights to 0.5, takes the cancellation branch, and gives -90 degrees. facing only checks keys stops, so eligibility skips the guard it applies to the same angles and weights from keys.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts
- size: design
- cause: role arc checks have no coverage for authored shader values
- confidence: sure

## Seeking before a voice's first GPU target answer keeps that future answer
- where: src/gpu/answers.ts:186 (Answers.back), src/gpu/answers.ts:445 (Answers.unnamed)
- scenario: Cue a target-only shader on a mix with history, save a frame after the cue without probing or folding, then advance and let the first GPU fold reject the cell. Seek to the saved frame with the target now accepting. The voice's cue survives the seek, but back only examines subjects with past answers from drops. The future rejection stays in known.by, and unnamed returns it without asking the target. The rule in docs/decisions.md says to let go of a target answer made after the sought frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first target meetings are missing from seek invalidation
- confidence: sure

## Files read
src/gpu/answers.ts
src/gpu/eligible.ts

<!-- done: 5 findings, files read: 2 -->
