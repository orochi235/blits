## The anchor menu disables presets that need no other voice
- where: apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)
- scenario: Select the only voice in a composition. The menu cannot insert “start at 1 s, be gone by 3 s,” even though that placement uses only absolute times and works when entered manually.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blanket dependency on a candidate voice
- confidence: sure

## Suggested anchors can name voices outside the lookup scope
- where: apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)
- scenario: Give a voice a group owner and put a top-level voice earlier in the same score than one of its siblings. The “start after it ends” preset names the top-level voice. A plain name is resolved among siblings, so the suggested anchor cannot resolve that voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groups.ts
- size: function
- cause: candidate selection ignores owner scope
- confidence: sure

## Voice names with quotes or backslashes break the anchor placeholder
- where: apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)
- scenario: Name a sibling `Lead "A"` and select the voice that waits on it. The displayed JSON example interpolates the quotes unescaped and fails to parse if entered as shown. A serialized placement preserves the name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unescaped JSON interpolation
- confidence: sure

## Anchor presets can disable a voice placed by a span
- where: apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)
- scenario: Select a voice inside a span alongside another voice and insert “start with it.” The row saves a start anchor even though the span owns the start. Compilation then refuses the voice. The menu can prevent start and in placements in this context while still allowing end-side edits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preset actions ignore span ownership
- confidence: sure

## Reverting invalid anchor text leaves a parse error on valid JSON
- where: apps/playground/src/app/AnchorRow.tsx:19 (AnchorRow)
- scenario: With a valid anchor saved, enter invalid JSON and press Enter, then press Escape. The input restores the valid saved JSON, but the row keeps its previous parse error and the input stays marked invalid. Enter on the restored value does not clear it because the draft refuses to commit an unchanged value.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: parse error survives discarding its draft
- confidence: sure

## Blend stop readouts count voices playback has skipped
- where: apps/playground/src/app/BlendField.tsx:27 (BlendRow)
- scenario: Blend three voices, then give the middle voice an invalid patch expression. Cueing skips that voice and plays a two-member blend. Its last voice still shows “stop 3 of 3,” and the rejected voice still claims a full-weight stop at 0.50. Readouts should track the members actually cued.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: cueing and inspector count different member lists
- confidence: sure

## A blank blend editor silently keeps running the old signal
- where: apps/playground/src/app/BlendField.tsx:45 (BlendRow)
- scenario: Delete all text in an existing blend's expression and press Enter or blur. The editor stays blank without an error, yet the blend keeps using the old expression. The row should either reject blank visibly and restore the previous text, or commit a defined clear action.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rejected draft remains visible as if accepted
- confidence: sure

## The follow-a-level weight preset silently mutes voices without a mouse level
- where: apps/playground/src/app/WeightField.tsx:9 (WeightRow)
- scenario: On the default stagger wave composition, switch a voice's weight to signal and insert “follow a level.” The composition has no `mouse` level, so the inserted expression compiles and returns zero indefinitely. It also ignores any level the user created under a different name. The preset should bind to an available level or require the user to choose one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hard-coded missing level resolves to zero
- confidence: sure

## Whitespace-only optional expressions disable the voice instead of clearing the field
- where: apps/playground/src/app/SpecFields.tsx:233 (CodeRow)
- scenario: Replace the target or stagger expression with spaces and press Enter. The visually blank field saves a truthy string, which is compiled as an empty expression and leaves the voice out of playback. An empty string clears the field as advertised.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: line
- cause: optional expression presence uses raw string truthiness
- confidence: sure

## Unrelated release events split one spinner hold into multiple undo steps
- where: apps/playground/src/app/drafting.ts:41 (settleOnEnd)
- scenario: Hold Arrow Up in a numeric field, briefly press and release another key, then keep holding Arrow Up. The other key's keyup settles the draft early, while subsequent Arrow Up repeats start another step. Undo once then restores an intermediate value rather than the value before the hold.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: global end events are unrelated to the originating gesture
- confidence: sure

## An active burst can leave another composition's draft unrecorded
- where: apps/playground/src/app/drafting.ts:28 (settleOnEnd)
- scenario: Start a burst using one Draftable, then start one using a second Draftable before the end event or timeout, such as two mounted playground instances with a paused numeric draft. Finishing refreshes only the first instance's callback. The second instance's next Undo drops the draft without allowing Redo, and its next regular edit can absorb the pending change.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending settlement is a singleton shared by independent histories
- confidence: sure

## Switching a numeric weight to signal resets it to full weight
- where: apps/playground/src/app/WeightField.tsx:37 (WeightRow)
- scenario: Set a voice's numeric weight to 0.25 and select the signal form to begin editing. The row commits a constant 1 immediately, changing the mix before any signal is entered. A constant 0.25 signal would preserve the current weight through the form change.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: conversion uses a fixed default instead of the current value
- confidence: sure

## The start control accepts edits that a start anchor overrides
- where: apps/playground/src/app/SpecFields.tsx:314 (sharedNodes)
- scenario: Give a voice a start or in anchor, then edit its start in the Voice panel. The control saves and shows the entered value even though the compiler drops it and the clip body is locked against a start edit. The panel should indicate that the anchor determines the current start and prevent an ineffective edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx, apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: start availability omits anchor precedence
- confidence: sure

## The fit readout forces the whole Voice pane to scroll sideways at narrow widths
- where: apps/playground/src/app/Group.module.css:125 (fit result layout)
- scenario: Set the sidebar to its supported 280 px minimum and select a running span. The five readout cells each reserve at least 9ch plus four gaps, inside the sidebar's tab and panel padding. They cannot wrap, so some fit values extend beyond the visible pane and require horizontal scrolling on the whole Voice tab.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed five-column minimum with no narrow layout
- confidence: likely

## Files read

apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/PanelTabs.module.css
apps/playground/src/app/PanelTabs.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts

<!-- done: 14 findings, files read: 9 -->
