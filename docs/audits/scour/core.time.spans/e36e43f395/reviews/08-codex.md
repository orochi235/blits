## A custom fit can declare a budget met using a rate the engine discards
- where: src/engine/time/fit.ts:340 (settle)
- scenario: In a 500 ms span with spill set to overrun, play a required 1,000 ms child, sync to 100 ms, and explicitly write the child's rate to 1. Cue another child to refit, with a custom Fit returning a factor of 3 for the first child. settle prices the pinned child's remaining 900 ms as 300 ms and can return fell false. fit applies a factor of 1 and reports an overrun. The budget decision should use the same pinned rate as playback.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: function
- cause: rate normalization follows the fit decision
- confidence: sure

## A pending child pinned to reverse can be counted as skipped and still play in full
- where: src/engine/time/span-plan.ts:176 (planFit)
- scenario: Under a 500 ms span, queue a 400 ms required child followed by a 50 ms child with ballast enabled. Set the pending child's rate to -0.25 and refit. It now needs 200 ms, so shed marks it skipped and layout charges zero. fit leaves the pinned negative rate and places it at its end, and move.ts explicitly exempts rate-written voices from the skipped reverse exit. It plays backward for 200 ms even though the span reports a skip and a short layout.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: function
- cause: reverse skip protection only covers playing children
- confidence: sure

## A reversal starting at the lower edge disappears from the span's queue
- where: src/engine/time/span-plan.ts:115 (lineUp)
- scenario: Play a required 300 ms child at +1, seek it to 0 after it has begun, then ramp to -1 over 200 ms and cue a successor without advancing mix time. The child moves 50 ms forward before turning and reaches its lower edge after 200 ms. leftOf returns zero because the ramp targets a negative rate and elapsed equals the lower edge. The queue starts the successor immediately even though the first child still has 200 ms to run.
- evidence: read
- severity: medium
- size: function
- cause: endpoint distance filters out a live ramp before checking its crossings
- confidence: sure

## A finite span drops children whose earliest anchor is still waiting at the budget
- where: src/engine/time/spans.ts:309 (lapses)
- scenario: Cue a child under a 100 ms span with spill set to overrun and earliest set to an unannounced score mark, as in the announcement pattern in test/span-floors.test.ts. With the mark still unanswered at 100 ms, the child has start Infinity and plays returns false, so the span releases and drops the child. Announcing the mark at 150 ms can no longer place it. The earliest contract says the child waits, and a floor already resolved to 150 ms keeps this same span alive.
- evidence: read
- severity: medium
- size: function
- cause: budget expiration treats an unresolved floor as an empty span
- confidence: sure

## A nested span's default parent claim has the wrong priority
- where: src/engine/time/span-plan.ts:186 (planFit)
- scenario: A parent using a custom fit to allocate time by Claim.priority receives weak for a nested span with no explicit priority options. The nested Fitting has its default strong priority, and SpanSpec.parentPriority promises to default to that priority. A custom fit has no way to recover the promised value from the claim.
- evidence: read
- severity: low
- size: line
- cause: fallback reads the raw option instead of the resolved span priority
- confidence: sure

## Conclude can leave a skipped child waiting behind a nested span
- where: src/engine/time/fit.ts:264 (conclude)
- scenario: Use conclude() directly as a queue span's fit. Cue a 400 ms nested span followed by an ordinary patch with no earliest floor in the same frame. The nested span cannot skip, so its 400 ms length still advances the queue and the ordinary patch's last frame waits until 400 ms. conclude promises to jump remaining children as early as their floors allow, which for this patch is now.
- evidence: read
- severity: low
- size: function
- cause: conclude sets skip flags without bypassing predecessor timing
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/span-plan.ts
src/engine/time/spans.ts

<!-- done: 6 findings, files read: 3 -->
