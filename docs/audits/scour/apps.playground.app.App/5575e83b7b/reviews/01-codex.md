## Moving a level slider while paused leaves the stage and plots stale
- where: apps/playground/src/app/App.tsx:280 (App)
- scenario: Open a preset whose voice weight reads a level, pause, and move that level's transport slider. The slider moves, but App only sets the signal and rerenders the existing columns. The stage and inspector keep showing the previous value until playback or another operation pulls a frame. They should show the current level at the paused playhead.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: signal edit does not refresh the paused frame
- confidence: sure

## Debug-panel seeks leave a paused playground on the old frame
- where: apps/playground/src/app/App.tsx:65 (App)
- scenario: Open with `?panel`, pause using the playground transport, then seek using the debug panel. The panel moves the mix, but the playground stops its animation-frame callback and has no other path to read the new mix time, so the score and stage remain on the old frame. The repository requires debug-panel seeks to move what is on screen.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/blits/player.ts
- size: function
- cause: external clock changes are observed only during playback
- confidence: sure

## The stage text field truncates supplementary Unicode characters at half the allowed count
- where: apps/playground/src/app/CompositionControls.tsx:142 (StageControls)
- scenario: Paste 120 emoji such as 😀 into the letters stage. The field's HTML maximum of 200 UTF-16 code units cuts the text to about 100 emoji, even though the composition editor and loader allow 200 code points.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: HTML length limit uses different units from composition validation
- confidence: sure

## Dragging the score ruler leaves playback running underneath the scrub
- where: apps/playground/src/app/App.tsx:121 (App)
- scenario: While playing, drag the ruler to the middle and hold the pointer still before releasing. ScoreLanes sends a seek at pointer-down and on movement, but playback keeps syncing even while the pointer is held. The playhead moves away from the chosen time and may loop. Scrubbing a whole mix should suspend sync until the gesture ends, then rebase before resuming.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: design
- cause: scrub handler has no gesture lifecycle
- confidence: sure

## Shortening a paused composition can leave the playhead past the end
- where: apps/playground/src/app/App.tsx:101 (App)
- scenario: Pause a long preset at 4,000 ms and change length to 2,000 ms. The rebuild goes back to the old transport time and the stopped playback loop never checks the new end. The score is now 2,000 ms long, while its transport and preview are still at 4,000 ms. An explicit scrub through the same score clamps to 2,000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: composition rebuild preserves an out-of-range playhead
- confidence: sure

## The header clips the length field on narrow screens
- where: apps/playground/src/app/Rows.module.css:38 (.bar)
- scenario: Open the playground on a 375 px-wide phone. Undo, redo, preset, title and length are in one nonwrapping bar with inflexible children. LabShell moves the action container as a unit and clips its horizontal overflow, leaving controls at the right unreachable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nonwrapping action bar inside a clipping header
- confidence: sure

## The inspector omits each voice's solo color
- where: apps/playground/src/app/Inspector.tsx:41 (Inspector)
- scenario: Open a preset with differently colored voices and pick a subject. The inspector promises a per-voice solo for each channel, but the color branch only passes each sample's full-mix color to ColorStrip, even when the same sample has solo colors. The user cannot inspect how each voice colored the subject on its own.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: color branch reads only the full mix
- confidence: sure

## Reloading a stock preset clears the preset menu selection
- where: apps/playground/src/app/Header.tsx:34 (Header)
- scenario: Select an unchanged stock preset such as anchors and reload. Storage restores an equivalent composition as a new object. Header compares references, so the menu has no selected option even though exactly the same preset is loaded, and shows the composition title as placeholder text.
- evidence: read
- severity: low
- fix:
- size: function
- cause: preset recognition relies on object identity across serialization
- confidence: sure

## Changing level bounds can leave the active slider value outside them
- where: apps/playground/src/app/App.tsx:101 (App)
- scenario: Use a level with authored value 0 and bounds 0–1, move the transport slider to 1, then change the authored max to 0.5. The authored value is still 0, so Player keeps the override at 1 and reapplies it to the new mix. The slider's range now ends at 0.5 but the composition still receives 1 from it until the slider is moved again.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: override reconciliation checks authored values but ignores bounds
- confidence: sure

## A pipe in an imported voice ID hides its diagram fault
- where: apps/playground/src/app/App.tsx:80 (App)
- scenario: Import a composition with a voice ID of `lead|echo` and an invalid patch expression on that voice. The loader accepts the ID, but the fault set contains `lead` and `echo` instead of `lead|echo`. The real faulted voice has no fault indicator, and unrelated voices with those shorter IDs can be flagged.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fault identifiers are split on a legal ID character
- confidence: sure

## The read-only share field suppresses composition undo
- where: apps/playground/src/app/undoKeys.ts:12 (keepsOwnUndo)
- scenario: With an undoable edit and clipboard access refused, focus the read-only fallback link and press Cmd/Ctrl-Z. The field has no edits to undo, but the selector claims the shortcut for it, so the composition does not undo either.
- evidence: read
- severity: low
- fix:
- size: line
- cause: input classification ignores read-only state
- confidence: sure

## Files read

apps/playground/src/app/AnnouncedFields.tsx
apps/playground/src/app/App.module.css
apps/playground/src/app/App.tsx
apps/playground/src/app/CompositionControls.tsx
apps/playground/src/app/Header.tsx
apps/playground/src/app/Inspector.tsx
apps/playground/src/app/Rows.module.css
apps/playground/src/app/freshVoice.ts
apps/playground/src/app/undoKeys.ts
apps/playground/src/app/useTracksOpen.ts

<!-- done: 11 findings, files read: 10 -->
