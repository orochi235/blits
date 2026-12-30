## The around contract incorrectly promises that its ball bounds every blend member
- where: src/types/mix.ts:779 (Mix.around)
- scenario: Use `mix.around(ball)` as the selector of a two-member blend, with subjects plotted both inside and outside the ball. Outside the ball the selector is zero, which selects the first member at full weight, so its patch still contributes there. The declaration says a voice the signal weighs is bounded as if cued within the ball. The implementation deliberately binds only blend members whose share at selector zero is zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: direct-weight guarantee applied to blend selectors
- confidence: sure

## Columns accepts excluded pose fields when the buffers come from a variable
- where: src/types/mix.ts:224 (Columns)
- scenario: For a pose with `x: number` and `label?: string`, allocate `const into = { x: new Float64Array(1), label: new Float64Array(1) }` and call `m.pull([subject], into)` while a patch contributes `label: 'ready'`. The shared `x` property makes the variable assignable to `Columns`, since the mapped type erases `label`. The pull enumerates the label buffer and throws when its numeric writer encounters the string. Explicitly refusing ineligible pose keys would catch this call when checking the variable.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: key erasure permits extra properties in structural assignment
- confidence: sure

## Files read

src/types/mix.ts

<!-- done: 2 findings, files read: 1 -->
