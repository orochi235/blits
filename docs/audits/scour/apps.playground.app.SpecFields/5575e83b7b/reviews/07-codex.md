## Anchor presets offer voices that were omitted from the mix as wait targets
- where: apps/playground/src/app/AnchorRow.tsx:26 (AnchorRow)
- scenario: Put two sibling voices before the voice being edited, give the first sibling a malformed target expression, and insert “start after it ends.” Compilation leaves the first sibling out of the mix, but the row still suggests it as “it” and inserts an anchor to its name. The new start cannot resolve even though the second sibling is available.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts, apps/playground/src/app/SpecFields.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: target selection only checks composition membership
- confidence: sure

## An anchor validation error can remain under a valid value restored by Undo
- where: apps/playground/src/app/AnchorRow.tsx:24 (AnchorRow)
- scenario: Set a valid anchor, submit malformed JSON in the same row, then invoke the lab's Undo action to restore the prior anchor. The expression input resets its draft when the serialized value changes, but the row still marks the restored value invalid with the malformed draft's error. The error should be cleared along with that draft.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation state lives outside the draft reset
- confidence: sure

## Pane resize handles accept sizes that the grid cannot display
- where: apps/playground/src/app/Layout.tsx:72 (Layout)
- scenario: With the main content about 700 px wide, the stage cannot occupy 640 px because the diagrams reserve 240 px plus gutters and the seam. The handle still starts from the stored 640 px, so moving it toward a smaller stage has no visible effect until the requested size falls below the grid's available space. The score has the same dead range when its stored height exceeds the room left after the 200 px top-row minimum. Resize input and the announced size should track the rendered seam.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.module.css
- size: function
- cause: resize values and limits ignore the available grid space
- confidence: sure

## The span order menu offers choices that silently fail when the span holds a blend
- where: apps/playground/src/app/SpanFields.tsx:26 (spanGroup)
- scenario: Set a span to together, place two finite voices with the same role inside it, and activate the blend. The order menu still offers stagger, queue, and default (queue). Selecting any of them calls setGroup, which returns the original composition because the blend requires together. The menu should show which choices are unavailable and why.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: order control ignores the span's blend members
- confidence: sure

## Editing start moves valid pre-roll times to zero
- where: apps/playground/src/app/SpecFields.tsx:386 (writtenShared)
- scenario: Enter -500 in an unanchored voice's start field so its first visible frame is already 500 ms into the patch at the mix origin. The write instead stores 0 and plays from the beginning. A negative start is normal engine input, as in test/engine/history/tape/replay-frames.test.ts:78.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unconditional lower clamp on a signed clock position
- confidence: sure

## Both unblend controls silently fail when unblending would retarget a mark query
- where: apps/playground/src/app/BlendField.tsx:53 (BlendRow)
- scenario: In composition order A, C, B, D, blend A and B and give the blend a custom mark named peak. Tag B and C lead, leaving C without peak. Anchor D to peak on the first voice tagged lead. B is first while blended because it cues alongside A. Unblending would make C first, so setBlend keeps the composition. The enabled unblend button silently does nothing, and clearing the expression leaves a blank editor while the old signal still plays. Both controls should surface the dependency.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: unblend controls ignore rejected composition edits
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

<!-- done: 6 findings, files read: 8 -->
