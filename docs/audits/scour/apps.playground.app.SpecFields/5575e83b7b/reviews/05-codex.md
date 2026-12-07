## Anchor presets can insert a plain name that the anchor cannot resolve
- where: apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)
- scenario: Select a top-level voice when the first other voice in its score belongs to a group and a later voice is top-level. The row calls the nested voice “it” and inserts its plain name. Plain-name anchors only resolve among siblings, so the inserted anchor cannot wait on that voice even though a valid sibling was available.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groups.ts
- size: function
- cause: candidate search omits sibling ownership
- confidence: sure

## The anchor menu blocks absolute placement when there is no other voice
- where: apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)
- scenario: With one voice in the score, the insert menu disables “start at 1 s, be gone by 3 s.” That preset only uses absolute times and should be available for the first voice.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: every preset is treated as dependent on “it”
- confidence: sure

## Anchor placeholder shows invalid JSON for a name containing quotes
- where: apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)
- scenario: Name a sibling `Lead "A"` and inspect an empty anchor. The placeholder embeds its quotes unescaped and typing the example produces a parse error. The example should use the same JSON escaping as the insert menu.
- evidence: read
- severity: low
- fix: apps/playground/src/app/AnchorRow.tsx
- size: line
- cause: raw name interpolation into JSON
- confidence: sure

## Anchor validation error survives discarding the invalid edit
- where: apps/playground/src/app/AnchorRow.tsx:23 (AnchorRow)
- scenario: With a valid saved anchor, type malformed JSON and press Enter to see the error. Press Escape to restore the saved JSON. The invalid state and error remain even after blur because the child discards the draft without notifying AnchorRow, and it skips committing text equal to the saved value.
- evidence: read
- severity: low
- fix: apps/playground/src/app/SpecFields.tsx, apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: error stored independently of the draft lifecycle
- confidence: sure

## Clearing a blend expression leaves the editor blank while the old signal plays
- where: apps/playground/src/app/BlendField.tsx:45 (BlendRow)
- scenario: Delete the entire blend expression and press Enter. The editor records the empty string as sent, but the handler silently discards it. The blank field persists on blur without feedback while the previous expression still controls the blend. A rejected blank edit should surface an error or restore the active expression.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/BlendField.tsx
- size: function
- cause: silent empty commit rejection
- confidence: sure

## Concurrent numeric bursts can leave the second history unsettled
- where: apps/playground/src/app/drafting.ts:28 (settleOnEnd)
- scenario: Call the exported burst wrappers for two independent draft histories before either reaches an end event, for example two number controls committing from idle timers. The second call only refreshes the first history's timer. On release or timeout only the first history records its draft, leaving the second edit outside undo history.
- evidence: read
- severity: low
- fix: apps/playground/src/app/drafting.ts
- size: function
- cause: module-wide end callback retains the first settle function
- confidence: sure

## A span child can insert a start anchor that prevents it from playing
- where: apps/playground/src/app/AnchorRow.tsx:43 (AnchorRow)
- scenario: Select a voice under a span that has another named voice in its score, then insert “start after it ends.” The row writes a start placement even though its hint says the span places the child. The span compiler rejects the child for having a start anchor. The menu should exclude placements that the current child cannot use.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx, apps/playground/src/blits/anchor.ts
- size: function
- cause: the span constraint only affects the hint
- confidence: sure

## The weight menu inserts a silent level signal in scores without a mouse level
- where: apps/playground/src/app/WeightField.tsx:9 (PRESETS)
- scenario: In the anchors or span-fit preset, set a voice's weight to a signal and choose “follow a level.” The expression always reads `mouse`, which these scores do not define. The compiler supplies a constant zero for that name, so the voice vanishes without a diagnostic. The insertion should use a level present in the current score or explain that it requires one.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/WeightField.tsx
- size: function
- cause: hard-coded level name without checking the composition
- confidence: sure

## The fit result overflows the sidebar at supported narrow widths
- where: apps/playground/src/app/Group.module.css:125 (.result)
- scenario: Select a running span and drag the sidebar to 280 px. The five unwrapped cells need at least 45ch plus four gaps before panel padding. The readout extends past the available space and needs horizontal scrolling to see the last fields. The result should reflow within the supported width.
- evidence: read
- severity: low
- fix: apps/playground/src/app/Group.module.css
- size: line
- cause: fixed five-column grid with unshrinkable cells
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

<!-- done: 9 findings, files read: 9 -->
