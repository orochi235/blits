## The anchor menu offers to start after an endless voice
- where: apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)
- scenario: Put a looping-forever voice first and select a second top-level voice → the first is suggested as “it,” and “start after it ends” is enabled. Inserting it leaves the second voice pending indefinitely because the first has no scheduled end. The end-dependent preset should require an end the suggested voice can reach, while start-dependent presets can still use that voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: preset eligibility checks name resolution without checking the requested edge
- confidence: sure

## A lone span child is shown an example that waits on a nonexistent sibling
- where: apps/playground/src/app/AnchorRow.tsx:41 (AnchorRow)
- scenario: Create a span with one child and no sibling called intro, then copy the anchor placeholder into the field → the editor saves an out anchor waiting on intro, which cannot supply that edge. The placeholder should demonstrate a usable span-compatible placement, such as a numeric out.
- evidence: read
- severity: low
- size: line
- cause: fallback references a hardcoded name
- confidence: sure

## Fit times wrap inside the columns intended to keep the readout stable
- where: apps/playground/src/app/Group.module.css:125 (fit result grid)
- scenario: Narrow the inspector until each fit-result column is close to its 9ch minimum, then view the 2000.0 ms budget in the span fit preset → the padded value occupies ten numeric characters and can wrap its unit or digits. The readout should wrap whole cells to a new row while keeping each value together.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FitReadout.tsx
- size: function
- cause: column minimum is smaller than the formatted value and cells allow arbitrary wrapping
- confidence: likely

## Inserting an out preset can preserve a start anchor forbidden by the span
- where: apps/playground/src/app/AnchorRow.tsx:32 (AnchorRow)
- scenario: Open a saved composition containing a child with `start: 0` and `anchor: { start: 500 }` under a span alongside a valid sibling. The loader accepts that shape and compilation reports the child's anchor error. The menu still offers “fade out when it starts” and saves the merged placement with the forbidden start intact. Pasting that same merged JSON is refused by this row. Both paths should check the complete placement against the span restriction.
- evidence: read
- severity: low
- size: function
- cause: menu validates only the preset edge against span rules
- confidence: sure

## Files read
apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/useScore.ts
<!-- done: 4 findings, files read: 7 -->
