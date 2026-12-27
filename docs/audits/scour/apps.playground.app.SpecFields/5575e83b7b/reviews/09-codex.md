## Anchor presets offer an uncued voice as “it”
- where: apps/playground/src/app/AnchorRow.tsx:26 (AnchorRow)
- scenario: Give the first sibling, “intro”, a syntax error in its target expression, and leave a second sibling cued normally. On a third voice, “it” is still “intro”. Inserting “start after it ends” makes the third voice wait for a mark the compilation cannot produce. The preset should offer the cued sibling or indicate that there is no eligible target.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: suggestions use composition membership without cue status
- confidence: sure

## Anchor validation errors can survive replacement of the invalid draft by undo
- where: apps/playground/src/app/AnchorRow.tsx:24 (AnchorRow)
- scenario: Edit an anchor successfully, submit malformed JSON in the same field, then undo the successful edit with the lab toolbar. ExprInput resets to the restored anchor when its value changes, but the row still displays the parse error for the discarded JSON. The restored value should display without that error.
- evidence: read
- severity: low
- size: function
- cause: validation state outlives the draft
- confidence: sure

## Resizing a constrained pane starts from a hidden size
- where: apps/playground/src/app/Layout.tsx:72 (Layout)
- scenario: Load the default 640px stage in a window where the main column is about 600px wide. The diagrams take at least 240px, so the stage renders below 360px, but the handle starts at 640px. Drag the divider 50px toward the stage and it stays in place. The score divider has the same dead travel when its 300px requested height exceeds the space left after the 200px top row. A divider should start dragging from its rendered position.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.module.css
- size: function
- cause: handles use persisted sizes before grid constraints
- confidence: sure

## The start field silently snaps valid negative times to zero
- where: apps/playground/src/app/SpecFields.tsx:386 (writtenShared)
- scenario: In an unanchored voice's start field, enter −200 ms to have a one-second patch already 200 ms into its pass at the composition origin. The row saves 0 and the patch starts from its first frame. Composition loading accepts the same finite negative start and passes it to blits, which honors it.
- evidence: read
- severity: medium
- size: line
- cause: nonnegative clamp on a signed time
- confidence: sure

## Voice expressions do not commit after typing rests as documented
- where: apps/playground/src/app/SpecFields.tsx:239 (ExprRow)
- scenario: Change a voice's target expression and leave focus in the field. The README says the edit commits once typing rests, but ExprRow disables idle commits, so the stage keeps the previous target until Enter or blur.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: documented commit trigger differs from configured trigger
- confidence: sure

## A one-member blend's readout gives a signal stop even though the weight is constant
- where: apps/playground/src/app/BlendField.tsx:42 (BlendRow)
- scenario: Blend a role containing one voice or delete all but one member from a blend. The row displays “stop 1 of 1: full at 0.00”, but the engine gives the sole member the full share at every finite signal value. The readout should say the sole member always has the full share.
- evidence: read
- severity: low
- size: line
- cause: stop readout assumes signal-dependent shares
- confidence: sure

## Fit readout shows infinite overrun as “none”
- where: apps/playground/src/app/FitReadout.tsx:14 (FitReadout)
- scenario: Give a span a 1,000 ms budget and set its spill to overrun, then set a finite child's playback rate to 0. Its remaining duration is infinite, so the fit reports infinite length and overrun. Both cells display “none”, the label used for an unset budget, even though the frozen child extends the fit indefinitely.
- evidence: read
- severity: low
- size: line
- cause: shared formatter treats all infinity as an absent budget
- confidence: sure

## Files read

apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/Layout.module.css
apps/playground/src/app/Layout.tsx
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/SpecFields.tsx

<!-- done: 7 findings, files read: 8 -->
