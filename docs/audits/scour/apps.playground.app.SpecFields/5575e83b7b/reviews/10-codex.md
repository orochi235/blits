## An external anchor change can leave a validation error on valid text
- where: apps/playground/src/app/AnchorRow.tsx:55 (AnchorRow)
- scenario: Commit malformed JSON on a clip with an existing anchor, then undo the previous anchor edit. The expression field resets to the restored anchor text, but the local error still marks that valid text invalid. Pressing Enter on the restored value does not clear it because the draft hook skips unchanged text.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation error outlives the draft it describes
- confidence: sure

## The unblend controls silently fail when unblending would break an anchor
- where: apps/playground/src/app/BlendField.tsx:53 (BlendRow)
- scenario: In the composition from playground's blend test for a last-match anchor cycle, the blend's cue order keeps the reply's last-match query safe. Clicking Unblend or clearing the signal invokes an edit that returns the original composition. The button stays enabled with no explanation, and clearing the signal leaves a blank draft even though the blend remains active.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: unblend refusal is absent from the control's validation
- confidence: sure

## Resize handles can retain sizes the grid cannot display
- where: apps/playground/src/app/Layout.tsx:72 (Layout)
- scenario: Open the playground with a content pane around 800 px wide and its default 640 px stage setting. The diagram minimum leaves less than 560 px for the stage. Press Left once on the stage seam and its stored width steps down from 640 while the seam stays put. Several steps can disappear before it starts moving. The score seam has the same mismatch when its requested height exceeds the available space below the 200 px top row.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.module.css
- size: function
- cause: resize controls use preferred sizes even when the grid shrinks the tracks
- confidence: sure

## A blend member is offered as an anchor target for its own blend
- where: apps/playground/src/app/AnchorRow.tsx:27 (AnchorRow)
- scenario: Blend two sibling voices with no other sibling voices. The anchor row calls the other member “it” and enables “start with it.” The edit would give both members that anchor, making the named member wait on itself. The composition rejects it, so the enabled preset does nothing. Committing the equivalent JSON by hand leaves the rejected draft visible without an error.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts, apps/playground/src/blits/blend.ts
- size: function
- cause: anchor validation ignores the shared blend spec
- confidence: sure

## A span offers order choices that its blend prevents it from applying
- where: apps/playground/src/app/SpanFields.tsx:26 (spanGroup)
- scenario: Open a span set to together with a blended role inside it. Select queue, stagger, or the queue default. All three are enabled, but setGroup rejects the edit through introducesBlendFault, so the selection cannot take effect and the row provides no reason.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: span order options ignore blend compatibility
- confidence: sure

## The blend stop readout rounds values that it labels as full weight
- where: apps/playground/src/app/BlendField.tsx:42 (BlendRow)
- scenario: Blend four voices. The second says “full at 0.33.” Set the blend signal to 0.33 as shown and the second voice gets weight 0.99, leaving 0.01 on the first. The exact stop is one third.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounded stop presented as exact
- confidence: sure

## The delete row protects anchor dependencies for groups only
- where: apps/playground/src/app/SpecFields.tsx:275 (DeleteButton)
- scenario: Make a voice start after another voice ends, then open the latter voice and click Delete. This removes the only target, leaving the dependent voice waiting on a mark that cannot arrive. The same row blocks deletion when the target is a group.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/blits/anchor.ts
- size: function
- cause: deletion guard is restricted to groups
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
