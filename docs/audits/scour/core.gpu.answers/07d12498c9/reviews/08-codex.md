## Re-registering a dropped subject loses the target answer that a seek should restore
- where: src/gpu/answers.ts:169 (Answers.register)
- scenario: Extend the acceptance-before-drop case in test/gpu-answers.test.ts. Fold a cell whose target accepts, drop it, let the next fold reject it, then remove and re-add the cell through side.subjects while leaving the other cell registered. Seek to the saved frame before the drop and fold. Removing the cell deleted its saved acceptance, so the restored fold still rejects it instead of restoring the earlier acceptance.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: registration changes delete answers still reachable through history
- confidence: sure

## A long-lived GPU voice retains every dropped primitive subject ID in its answer metadata
- where: src/gpu/answers.ts:232 (Answers.keepPast)
- scenario: On a mix with a rolling in-memory history, register string IDs for a changing set of rows and fold a looping target voice. Drop each departing ID with Mix.drop and replace it in side.subjects. The drop deletes the current answer and removing the ID prunes its past array, but known.later retains the string key with an infinite from frame. Repeating this with new IDs grows the store for the lifetime of the voice even after the history window has passed every relevant frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: strong per-ID metadata has no expiration
- confidence: sure

## A later voice's callback can invalidate an earlier voice's answer for the current fold
- where: src/gpu/answers.ts:270 (Answers.of)
- scenario: Extend the nested-probe case in test/gpu-answers.test.ts to two looping shader voices. The first voice's target rejects a cell during eligibility. The second voice's target changes the flag read by the first target, then probes that cell, so the CPU records the first voice as reaching it. Table preparation still gets the first voice's cached rejection because the candidate check number has not changed. The submitted fold leaves out the first voice even though the nested probe established its acceptance before submission.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: candidate reuse misses meetings made by another voice's callback
- confidence: sure

## A CPU meeting can overwrite a GPU target answer that an older frame still needs
- where: src/gpu/answers.ts:325 (Answers.install)
- scenario: Extend the off-list CPU meeting test in test/gpu-answers.test.ts. Save a frame after the GPU rejects a cell, unregister the cell, advance, and let a CPU probe accept it after the target flag changes. Register it again and fold, then seek to the saved frame. The seek removes the later CPU record, but the GPU has already overwritten its earlier rejection in known.by without preserving it, so it still accepts the cell.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replacing a known answer with a CPU meeting overwrites the earlier history
- confidence: sure

## A zero-duration staggered shader can be refused for a pass index that is always zero
- where: src/gpu/eligible.ts:174 (why)
- scenario: Use the zero-duration shaderPatch form exercised in test/gpu-patch.test.ts, have WGSL read pass_index, and cue it with loop: true and a named stagger of 10 ms. Once the anchor's raw time is positive, eligibility divides it by the zero duration and reports an out-of-range pass, making side.channel return null when this is its only writer. CPU passAt returns 0 for zero duration and GPU rowClock leaves the base at 0 for the same case, so the shader can fold on the GPU.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pass-base validation divides by a duration the row clock does not divide by
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts

<!-- done: 5 findings, files read: 2 -->
