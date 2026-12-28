## Mix contribution bars invert on narrow screens
- where: site/src/explainers/Mix.tsx:212 (Mix)
- scenario: At a 200 px stage width, the 0.56 aspect gives 112 px of height. The bars' top is about 77 px and their bottom is 84 px, leaving only 7 px for the entire scale. At 180 px the top exceeds the bottom, so larger contributions extend down from the baseline and into the subject labels. The stage needs enough height for an upright chart at narrow widths.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: no minimum height for fixed vertical offsets
- confidence: sure

## Catch-up trace draws the resumed counter as a ramp
- where: site/src/explainers/Time.tsx:215 (CatchUp)
- scenario: With the default unprobed interval, B holds its old count until the first probe after 3.7 s. The plot connects the last held sample diagonally to the new count and marks that diagonal dotted, suggesting the count changed while it was still unread. The trace should hold the last count through the gap and jump at the resumed probe, as State's trace does.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: missing held-value point at resumption
- confidence: sure

## Catch-up caption describes every gridded step as one cell
- where: site/src/explainers/Time.tsx:165 (CatchUp)
- scenario: Set the grid to 500 ms and keep B's default 2.2 s gap. B's first resumed probe advances by multiple cells in one step. The caption says every hand ticks once per cell and each step receives one cell or nothing, contradicting both B's visible jump and the preceding explanation.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: one-cell claim omits skipped probes
- confidence: sure

## Hide-tab trace spreads the wake-up jump into the hidden interval
- where: site/src/explainers/Time.tsx:347 (run)
- scenario: With the default 2 s hide time and 2.5 s gap, the plain run's fade holds its last visible level while hidden and reaches full brightness on the first frame back. The graph slopes upward from the last hidden sample to that visible sample and draws the slope with the unread dash pattern. At a low frame rate the slope spans a visibly wider slice of the chart. The depicted change belongs at the first frame back.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: trace interpolates across the visibility transition
- confidence: sure

## State's target trace shows intermediate values the spring never uses
- where: site/src/explainers/State.tsx:242 (State)
- scenario: At the first target flip at 1.5 s, the spring switches from goal 1 to goal 0 in one sample. If the browser skips frames across that boundary, the dashed trace slopes between the two recorded values over the whole skipped interval, depicting a gradual target change while the rail shows a post that jumps. The dashed trace should hold the old level until the change and then jump.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: linear interpolation of a binary target
- confidence: sure

## Files read

site/src/explainers/Mix.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 5 findings, files read: 3 -->
