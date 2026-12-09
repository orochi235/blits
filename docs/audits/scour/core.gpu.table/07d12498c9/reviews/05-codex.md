## GPU subject fields stay stale after a touch
- where: src/gpu/buffers.ts:51 (Buffers.subjects)
- scenario: Register objects and a shader patch whose WGSL and JS implementations both read an object's numeric x field. Fold once, change x in place, then call mix.touch(subject) and fold again. The CPU reads the new x and the GPU dispatch runs, but the uploaded fields are reused because the list and field names are unchanged.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/submit.ts
- size: design
- cause: upload cache ignores subject-data invalidation
- confidence: sure

## Clearing the registration leaves its previous subjects retained by the upload cache
- where: src/gpu/buffers.ts:62 (Buffers.subjects)
- scenario: Fold a large registered list of objects, then replace it with an empty registration and leave the GPU side open. Dispatch exits before calling submit for an empty list, so Buffers.uploaded holds the old objects for the lifetime of the empty registration. Clearing the registration should release them.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: cache retains the registration across empty dispatches
- confidence: sure

## Staggered fractional loops finish at the wrong phase
- where: src/gpu/row-clock.ts:53 (rowClock)
- scenario: Cue a linear 0-to-1 keys patch of duration 1000 ms with loop: 2.5, freeze: 'after', and two named subjects with delays of 0 and 100 ms. At mix time 2550 the first subject has reached the end of its 2.5 passes while the second is still moving. The CPU holds the first at 0.5 in pass 2. The staggered row encodes passes minus one and its clock branch returns phase 1 for every finite end, so the GPU gives 1. The unstaggered table uses phaseAt and handles the same fractional end.
- evidence: read
- severity: medium
- fix: src/gpu/columns.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: staggered row clock assumes whole passes at the end
- confidence: sure

## Resuming a GPU fold skips CPU weight timing if no GPU query ran during fallback
- where: src/gpu/reads.ts:214 (Reads.read)
- scenario: Fold a keys voice weighted by (subject, {dt}) => Math.min(1, dt / 100). Add a temporary CPU-only patch on the same channel and probe the subject at 40 ms with no GPU query while that patch is active. Remove the patch by 60 ms and query the GPU channel again. Reads.by still contains the keys voice from its earlier fold, so resume is skipped and its dt starts at the earlier GPU read instead of the CPU probe at 40 ms.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: previous GPU eligibility is used as a proxy for intervening CPU reads
- confidence: sure

## Dropping a subject resets only one of its registered rows
- where: src/gpu/reads.ts:170 (Reads.drop)
- scenario: Register the same subject twice in a list ordered by draw instances, fold a voice with weight (subject, {dt}) => Math.min(1, dt / 100) at 40 ms, call mix.drop(subject), and fold again at 60 ms. The drop hook looks up one row for the subject and clears only that row's clock. That instance counts from the voice's start as a fresh CPU probe does, while the other instance counts from 40 ms and gets a different weight for the same subject.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/met.ts, src/gpu/answers.ts
- size: function
- cause: subject-wide drop is applied to a single row
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 5 findings, files read: 6 -->
