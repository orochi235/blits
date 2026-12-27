## Resize handles can move without moving their panes
- where: apps/playground/src/app/Layout.tsx:72 (Layout)
- scenario: With a 650 px content pane and the default 640 px stage setting, the diagrams reserve at least 240 px, so the rendered stage is at most 410 px. Arrow-key decreases from 640 px update the handle and persisted value without moving the seam until the value falls below the rendered width. The score has the same dead zone when the top row's 200 px minimum constrains its height. Resize steps should start at the displayed pane size.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.module.css
- size: function
- cause: resize controls use requested sizes while the grid constrains rendered sizes
- confidence: sure

## An anchor error survives an external replacement of the invalid draft
- where: apps/playground/src/app/AnchorRow.tsx:56 (AnchorRow)
- scenario: Change a valid anchor from one placement to another, then enter malformed JSON and commit it. Undo the last valid anchor edit. The draft resets to the earlier valid anchor through useDraft, but AnchorRow retains the parse error and marks the valid field invalid until another edit or Escape.
- evidence: read
- severity: low
- fix:
- size: function
- cause: parse error state does not follow the draft reset
- confidence: sure

## The anchor menu can strand a voice on a mark its suggested voice never emits
- where: apps/playground/src/app/AnchorRow.tsx:27 (AnchorRow)
- scenario: In the Anchors preset, select glint and insert “start at the mark "peak" it places inside itself”. The row picks intro as “it”, enables the action, and writes a wait for intro's peak. Intro has no authored peak, so glint never starts. The menu should check the selected voice's marks before offering that action.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: preset eligibility checks for a voice but ignores the mark it must emit
- confidence: sure

## The anchor field recommends a placement that it rejects under a span
- where: apps/playground/src/app/AnchorRow.tsx:54 (AnchorRow)
- scenario: Select one of the voices in the pair span in the Anchors preset. Its empty field gives a JSON example using start with the sibling's name. Typing that example is rejected because the span places the start. The placeholder should show an out or end placement that is available in this context.
- evidence: read
- severity: low
- fix:
- size: line
- cause: placeholder ignores span ownership
- confidence: sure

## The anchor editor leaves a silently refused placement visible as if saved
- where: apps/playground/src/app/AnchorRow.tsx:37 (AnchorRow)
- scenario: In the Anchors preset, change the pair group's anchor to {"start":{"after":"outro"}}. Outro already waits for pair's end, so setGroup refuses the cycle and leaves the composition unchanged. AnchorRow clears its error because parsing succeeded, and useDraft retains the submitted JSON because the stored value never changed. The field should report the refusal and distinguish the draft from the active anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/blits/groupEdits.ts
- size: design
- cause: parsing success is shown without feedback from the edit guard
- confidence: sure

## The start field silently rounds valid negative starts up to zero
- where: apps/playground/src/app/SpecFields.tsx:386 (writtenShared)
- scenario: Load a composition with an unanchored voice starting at -500 ms, which the loader accepts and the engine uses to enter playback already in progress. Change the field to -250 ms. The edit writes zero and the voice starts at the beginning instead of 250 ms into playback at time zero.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unconditional lower clamp on a signed start time
- confidence: sure

## Voice expression rows require Enter or blur despite the documented idle commit
- where: apps/playground/src/app/SpecFields.tsx:239 (ExprRow)
- scenario: Replace a voice's target with '(s) => s.row === 0' and leave focus in the field. The README's Voice panel entry says typed fields commit once typing rests, but this row disables idle settlement and the playing target only changes on Enter or blur.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: panel documentation describes an idle commit the expression rows disable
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
