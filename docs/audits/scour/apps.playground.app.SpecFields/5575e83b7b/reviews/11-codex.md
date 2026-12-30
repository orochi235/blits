## The anchor menu offers to start after a voice that repeats forever
- where: apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)
- scenario: Make the first eligible sibling repeat indefinitely, with no out or end anchor, then choose “start after it ends” on another voice. The preset is enabled and writes a wait for an end the sibling never reaches. The menu should refuse that end target, as the score does when choosing an edge to wait on.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: preset availability checks the target's identity without checking the requested end
- confidence: sure

## The anchor clear button can silently do nothing
- where: apps/playground/src/app/AnchorRow.tsx:90 (AnchorRow)
- scenario: Give a repeating voice a finite end anchor and make another voice start after it ends. The dependent voice's unchanged anchor would lose its end mark if the first anchor were cleared. Editing the first anchor to blank shows the edit's refusal, but clicking its clear button sends the same refused edit without explanation and remounts the input, discarding any refusal already shown there.
- evidence: read
- severity: medium
- size: function
- cause: clear bypasses the edit refusal check
- confidence: sure

## The “beat” anchor preset can wait for a voice instead of the announced mark
- where: apps/playground/src/app/AnchorRow.tsx:32 (AnchorRow)
- scenario: Open the marks-and-hits preset, which announces `beat` at 3000 ms. Name a top-level voice `beat` and select “start with the mark "beat"” on another voice. The inserted bare-name query defaults to the last match. Authored announcements are made before voices are cued, so the voice's start wins and the anchor follows it instead of the announced mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: the preset uses an ambiguous last-match name query
- confidence: sure

## An end preset can preserve an invalid start anchor under a span
- where: apps/playground/src/app/AnchorRow.tsx:32 (AnchorRow)
- scenario: Load a composition with a span child whose anchor includes `{"start":0}`, plus an eligible sibling under the span. The compiler reports that the span places the child and refuses to cue it. “Fade out when it starts” keeps that existing start edge when adding the out edge. The menu checks only the preset's own edge for the span restriction, so it can write the merged placement that the same field refuses when typed, leaving the child uncued.
- evidence: read
- severity: low
- size: line
- cause: the preset validates the fragment instead of the merged placement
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
