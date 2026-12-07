## Anchor insert disables templates that need no target voice
- where: apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)
- scenario: Select the only voice in a composition and try to insert “start at 1 s, be gone by 3 s” → the entire menu is disabled even though that template uses two absolute times and needs no other voice.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: one target requirement for every template
- confidence: sure

## Blend stop readout counts voices that never enter the blend
- where: apps/playground/src/app/BlendField.tsx:28 (BlendRow)
- scenario: Blend three voices, then give the middle voice a name that duplicates an already cued voice. Cueing rejects that member and plays the two valid voices. The first valid voice still reads “stop 1 of 3” and the rejected voice gets a stop of its own. The readout should describe the cued members or show that no stop was assigned.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: stops derived from role membership before cue validation
- confidence: sure

## Anchor insert can name a voice in a different owner that the cue cannot resolve
- where: apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)
- scenario: Put a voice under an owner and place a root voice earlier in the composition with the same score. Select the owned voice and insert “start after it ends.” The editor proposes the root voice, but the plain-name anchor only resolves among the owned voice's siblings, so the resulting cue cannot follow the proposed target.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groups.ts
- size: function
- cause: target picker omits the owner scope
- confidence: sure

## The anchor menu offers start placements that a span child cannot play
- where: apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)
- scenario: Select a voice inside a span with another voice available to wait on, then choose “start with it.” The row writes a start anchor and the cue compiler rejects the child, taking it out of playback. The menu should withhold start and in templates in this context.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: span restriction is shown only as a hint
- confidence: sure

## Canceling invalid anchor text leaves the restored value marked invalid
- where: apps/playground/src/app/AnchorRow.tsx:23 (AnchorRow)
- scenario: Start with a valid anchor, type malformed JSON, press Enter, then press Escape. The input restores the valid saved JSON, but the error and invalid state from the discarded draft persist. A canceled draft should clear its parse error.
- evidence: read
- severity: low
- fix: apps/playground/src/app/SpecFields.tsx, apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: parse error state outlives the rejected draft
- confidence: sure

## Clearing a blend expression leaves an empty editor while the old signal plays
- where: apps/playground/src/app/BlendField.tsx:46 (BlendRow)
- scenario: Select all of a blend expression, delete it, and press Enter. The row silently ignores the commit and the input keeps the blank draft because the saved value never changes. Playback still uses the previous signal while the field displays an empty value without an error.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blank commit is discarded without editor feedback
- confidence: sure

## Numeric bursts for two histories settle only the first history
- where: apps/playground/src/app/drafting.ts:28 (settleOnEnd)
- scenario: Two consumers of burstOf with their own Draftable histories each write a draft before the end event or timeout, as when two controls commit in one interaction. The second write only restarts the first timer. The end callback settles the first history and leaves the second draft pending, so redo cannot recover the second edit after undo drops it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending burst is global and retains only the first settle callback
- confidence: sure

## Expression rows commit on idle despite their documented commit behavior
- where: apps/playground/src/app/SpecFields.tsx:213 (ExprRow)
- scenario: Edit the target expression, pause for longer than the default 800 ms idle interval, then finish editing and press Enter. ExprInput commits the intermediate text to the composition and creates an undo step during the pause. The row documents a single commit on Enter or blur.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: expression row uses the input's default idle settlement
- confidence: sure

## The anchor example becomes invalid JSON for quoted voice names
- where: apps/playground/src/app/AnchorRow.tsx:34 (AnchorRow)
- scenario: Name the target voice Lead "A" and open another voice's empty anchor field. The displayed starter JSON contains unescaped quotes. Typing the example produces a parse error even though the target name is valid.
- evidence: read
- severity: low
- fix:
- size: line
- cause: JSON placeholder interpolates an unescaped name
- confidence: sure

## A blend expression's runtime error is invisible from its other members
- where: apps/playground/src/app/BlendField.tsx:30 (BlendRow)
- scenario: Blend two voices, select the second and enter `() => { throw new Error("bad blend"); }`. The code compiles and throws when the mix samples it. The blend row shares compile errors across members, but the runtime fault is recorded under the first cued member and the second voice's panel shows no fault for the shared expression.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/app/VoicePanel.tsx
- size: design
- cause: shared signal faults are kept only under one member's id
- confidence: sure

## The span fit result forces horizontal scrolling at the supported minimum panel width
- where: apps/playground/src/app/Group.module.css:125 (.result)
- scenario: Select a running span and resize the side panel to its 280 px minimum. The fit readout always lays out five columns, each at least 9ch, plus four 12 px gaps, inside the padded panel. The trailing result values are pushed off screen and require horizontal scrolling. The readout should reflow at that supported width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed column count with non-shrinking cells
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
<!-- done: 11 findings, files read: 9 -->
