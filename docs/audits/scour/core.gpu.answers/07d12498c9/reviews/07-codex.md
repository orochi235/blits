## Duplicate registration rows can give one subject different target or stagger answers
- where: src/gpu/answers.ts:251 (Answers.answer)
- scenario: Register the same object twice and cue a looping shader with a stagger that assigns an offset by incrementing a counter. The GPU asks twice and draws the rows at different phases. The CPU hook keeps the last row's delay while diagnostic projections use the first row's delay. All rows and readers should agree on the one answer for that voice and subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback answers accumulated by row instead of subject
- confidence: sure

## A first GPU fold can override a CPU meeting made inside its callback
- where: src/gpu/answers.ts:289 (Answers.unnamed)
- scenario: A target callback guards against reentry, probes its own subject on its outer call, returns true on the nested call, and returns false on the outer call. The CPU probe records a reached subject, but the first GPU fold uses the outer false and installs it permanently. A meeting completed by a nested probe should stand, as it does in the CPU's held path. The same discrepancy occurs if a nested stagger call gives a different delay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no record recheck after host callbacks
- confidence: sure

## Seeking back before a drop can keep the replacement GPU target answer
- where: src/gpu/answers.ts:287 (Answers.unnamed)
- scenario: With tape history, fold a looping shader solely on the GPU while its target accepts a registered subject. Later drop the subject, change the target's selection, and fold it again so the target rejects it. Seek to the first fold. Without a CPU record, the answer table uses the later rejection even though the drop was undone. The earlier accepted meeting should be restored.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: design
- cause: target answers held without meeting history
- confidence: sure

## Re-registering a subject can override its CPU meeting with an old GPU answer
- where: src/gpu/answers.ts:280 (Answers.unnamed)
- scenario: Fold a targeted voice with a subject rejected, unregister that subject, change the target's selection, and probe it while it is unregistered. The GPU hook deliberately gives no answer off the list, so the CPU can meet and accept it. Re-register it and the GPU returns the old rejection without checking the CPU record. GPU and CPU now disagree on whether the same voice reaches the subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached GPU answer takes precedence over a later CPU record
- confidence: sure

## Seeking past a cue leaves a parked voice's GPU answer hook attached
- where: src/gpu/answers.ts:139 (Answers.detach)
- scenario: Fold an unnamed targeted voice, seek back before its cue, then lose the GPU device. The seek moves the voice from the cued list into the transport's parked set before the seek listener detaches hooks. Device loss also visits only cued and gone voices. Replay the cue and the CPU can still take the stale target answer from the dead side. The hook also keeps the old answer table and its registered list alive.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: hook ownership tracked only through current voice lists at teardown
- confidence: sure

## Zero weight bypasses the GPU refusal for a finite unnamed stagger
- where: src/gpu/eligible.ts:55 (idle)
- scenario: Cue a 1,000 ms shader at weight zero with an unnamed stagger that returns 800 ms for a registered subject. Read the GPU channel before the cue ends. The idle path excludes the voice from eligibility, but the side still installs its answers as a silent meeting. A CPU probe at the same weight would meet the subject and extend the voice's end to 1,800 ms. The GPU meeting skips that update, so raising the weight at 1,100 ms can find the voice already gone.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: silent meeting bypasses stagger lifecycle eligibility
- confidence: sure

## Paged history leaves GPU drop and meeting history in memory
- where: src/gpu/met.ts:139 (Met.first)
- scenario: With a history store, keep a looping shader and repeatedly drop and refold a single registered subject in successive frames. The drop list keeps an entry per drop, and the epoch increments prevent the voice's meeting list from coalescing across drops. The pruning cutoff stays at zero even as the store pages those frames out, so both lists grow for the life of the scene. The history store should take over these records as specified in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/pack.ts
- size: design
- cause: GPU history retained outside the paging streams
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 7 findings, files read: 4 -->
