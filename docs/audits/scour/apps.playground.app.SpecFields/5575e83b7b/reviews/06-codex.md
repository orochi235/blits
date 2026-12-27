## The pane resize handles keep moving their reported values after their seams stop moving
- where: apps/playground/src/app/Layout.tsx:70 (Layout)
- scenario: With a 1,000 px content area, drag the stage seam right until the diagrams hit their 240 px minimum. The stage cannot grow past the remaining space, but the handle can keep increasing and persist a value as high as 1600. Dragging back or pressing the decrement key then leaves the seam stationary until the stored value catches up to the rendered width. The score seam has the same dead zone once the upper row hits its 200 px minimum. Both handles should track the rendered size and stop at the available limit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Layout.module.css
- size: function
- cause: static resize bounds disagree with the grid's available space
- confidence: sure

## Undo can leave an anchor parse error attached to valid JSON
- where: apps/playground/src/app/AnchorRow.tsx:24 (AnchorRow)
- scenario: Change a valid anchor from `{"start":1000}` to `{"start":2000}`, then submit malformed JSON. Undo the last successful edit while the same clip stays selected. ExprInput restores `{"start":1000}`, but AnchorRow still passes the rejected draft's parse error to the restored field.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation state outlives the draft it describes
- confidence: sure

## Anchor presets can offer an edit that silently fails for a blended clip
- where: apps/playground/src/app/AnchorRow.tsx:66 (AnchorRow)
- scenario: Blend two same-role sibling voices with no anchors, then select either one and insert “start after it ends” when the other is the suggested voice. The menu enables the preset. The shared anchor would make the suggested voice wait for itself, so withVoice rejects the edit. AnchorRow remounts the editor with its prior value and no error. The preset should be unavailable with a reason, or the attempted edit should explain its rejection.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts, apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: preset availability omits the blend-wide placement check
- confidence: sure

## A span offers order changes that cannot be applied while it holds a blend
- where: apps/playground/src/app/SpanFields.tsx:26 (spanGroup)
- scenario: Set a span to together, put two eligible same-role voices in it, and blend the role. The span's order menu still offers queue, stagger, and the default queue as enabled choices. setGroup rejects each choice because a blend needs together, so selecting it silently leaves the order unchanged. The menu should explain which orders are unavailable while the blend remains.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: static order options ignore the span's blend constraint
- confidence: sure

## The freeze selector reports none when the clip inherits a freeze
- where: apps/playground/src/app/SpecFields.tsx:376 (sharedConfig)
- scenario: Set a group's freeze to both, then inspect a keys voice inside it that has no freeze of its own. The panel displays none. Selecting none after choosing another mode removes the override and restores both, so the clip still freezes before and after. The unset choice should indicate inheritance.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unset and no effective freeze share one display label
- confidence: sure

## Fault counters report exceptions for callbacks that returned normally
- where: apps/playground/src/app/SpecFields.tsx:326 (FaultLine)
- scenario: Set a blend expression to `() => "high"` and play it. The expression compiles and returns a string. compileNumberSignal substitutes zero and counts a fault, then FaultLine says that calls threw. The readout should describe the count as faults or failed calls.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fault copy assumes all faults are exceptions
- confidence: sure

## A one-member blend shows a stop even though its full weight is independent of the selector
- where: apps/playground/src/app/BlendField.tsx:42 (BlendRow)
- scenario: Give one voice a role and blend that role. The readout shows “stop 1 of 1: full at 0.00,” suggesting that the selector has a distinguished full-weight point. The engine uses zero intervals for one member, so its share is full at every selector value. The readout should say it is always full.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the multi-member stop readout is reused for one member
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
