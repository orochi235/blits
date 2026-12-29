## The anchor preset for the announced beat can select a voice instead
- where: apps/playground/src/app/AnchorRow.tsx:31 (AnchorRow)
- scenario: Open the anchors preset, add a top-level voice named “beat” with a different start, then select “start with the mark ‘beat’” on another top-level voice. The preset writes a bare-name query, so the later-cued voice wins the default last resolution over the beat announced at 2000 ms. The preset should select the announced beat or explain that it cannot select it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: host mark preset uses an unqualified name
- confidence: sure

## The freeze selector saves a setting that motion voices ignore
- where: apps/playground/src/app/SpecFields.tsx:188 (FreezeRow)
- scenario: Open the spring retarget preset, select its spring voice, and choose “both” in Freeze. The row saves and displays the option, but blits ignores it for motion patches. The panel should make the unavailable setting clear.
- evidence: read
- severity: low
- size: function
- cause: freeze options ignore the selected patch kind
- confidence: sure

## Fit readings wrap as their values change at narrow panel widths
- where: apps/playground/src/app/Group.module.css:125 (.result)
- scenario: Narrow the span panel until the fit grid's columns are between 9ch and 10ch, then compare an unbudgeted span with one given a duration. The unbudgeted cell can show “none” on one line, while the ten-character padded reading with its ms unit can wrap, shifting the next grid row. The readings should keep a stable row height.
- evidence: read
- severity: low
- size: line
- cause: column minimum is shorter than the padded reading
- confidence: likely

## The anchor Clear button silently discards an edit that clearing the text explains
- where: apps/playground/src/app/AnchorRow.tsx:89 (AnchorRow)
- scenario: Give a repeating voice A a fixed end anchor and cue B after A ends. Clicking Clear on A tries to remove the only end B can reach. The edit is refused, but the button stays enabled and remounts the input without a reason. Clearing the same field with Enter shows that B would lose what its anchor waits on.
- evidence: read
- severity: medium
- size: function
- cause: the Clear button bypasses the edit refusal check
- confidence: sure

## A drag preview switches compositions when an opening finishes mid-gesture
- where: apps/playground/src/app/useScore.ts:53 (useScore)
- scenario: Start reading a composition file, then begin dragging a clip on the open score while the read is pending. If the file opens with the same clip ID before pointer-up, the drag still holds the old clip geometry, but the preview applies its edit to the newly opened composition and the release can move that composition's clip. The active gesture should be dropped when the opening changes, and a continuing drag should use the score it began on.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: design
- cause: preview and commit use the latest build with a drag from an earlier build
- confidence: sure

## Files read

apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 5 findings, files read: 7 -->
