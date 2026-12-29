## A seek before the first GPU meeting can keep a future target answer
- where: src/gpu/answers.ts:186 (Answers.back)
- scenario: Cue a looping targeted shader, save a history frame after the cue, then let the GPU first fold a subject on a later frame while its target is true. Never probe the subject on the CPU. Seek to the saved frame, make the next target answer false and fold. With no drops, known.past is empty, so back never checks the date of the first answer. unnamed reuses the future true answer even though there was no target answer at the sought frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rewind visits only subjects with drop history
- confidence: sure

## Removing a subject from the GPU list deletes answers that history can still reach
- where: src/gpu/answers.ts:169 (Answers.register)
- scenario: With history enabled, fold a GPU-only subject while its target returns true, drop it, and fold again while its target returns false. Register a list without the subject and then restore the original list. Seek to a frame before the drop. There is no CPU record for the subject, and registration deleted the saved true answer, so the next fold reasks the target and can return false instead of restoring true.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration prunes live history
- confidence: sure

## Dropped string IDs stay in the GPU answer dates for the life of the voice
- where: src/gpu/answers.ts:232 (Answers.keepPast)
- scenario: Keep a looping GPU voice on a mix with a finite history window. Register batches of new string IDs, fold them, drop them and replace the registration. Each drop writes an entry to the strong-ID portion of known.later. Removing the IDs clears their past arrays and the drop clears known.by, but the dates remain even after the history window passes. The map grows with every batch while the voice plays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dropped ID dates never expire
- confidence: sure

## The first successful GPU fold can use a target answer from before compilation
- where: src/gpu/answers.ts:271 (Answers.of)
- scenario: Request a new shader's output on a fresh GPU side while its target excludes a registered subject. The eligibility pass caches the rejection but no kernel is ready to fold it. Include the subject before compilation finishes, without probing or re-registering it. The next eligibility pass reuses the cached rejection even though the subject was never met. The first successful fold commits the old rejection and future CPU reads inherit it. The documented first-fold target read would include the subject.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: speculative answers survive across fold attempts
- confidence: sure

## A CPU meeting during GPU preparation can leave the submitted reach mask stale
- where: src/gpu/answers.ts:328 (Answers.install)
- scenario: On the first fold of a targeted shader, let the target initially reject a registered subject. Have the supported subjects field callback enable the subject and call mix.probe for it. Fields are uploaded after the timing block has been prepared, and the CPU probe takes the now-true target because the hook has not been installed. The GPU submits the old exclusion mask. Install sees the CPU record and corrects its own cache, but the returned GPU channel already omits the shader contribution the CPU included.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: meeting reconciliation runs after dispatch
- confidence: sure

## Files read
src/gpu/answers.ts
src/gpu/eligible.ts
<!-- done: 5 findings, files read: 2 -->
