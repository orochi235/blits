## The track visibility preference is read outside the playground's Lab
- where: apps/playground/src/app/App.tsx:115 (App)
- scenario: Click Hide tracks, then reload the playground → the hook requests a lab-scoped preference from above the Lab that supplies the playground storage key and adapter. It cannot read or write the intended viewer preference there.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useTracksOpen.ts
- size: function
- cause: persisted state hook outside its provider
- confidence: likely

## Opening a file or shared link can carry the selection into a different score
- where: apps/playground/src/app/App.tsx:81 (App)
- scenario: Select a voice, then open a saved version of the score in which the same voice ID has a different patch or name → the new score has that voice selected and editable immediately, whereas opening a preset explicitly clears the selection. File and hash opens advance the same opening marker that resets score folds.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: selection reset attached only to the preset handler
- confidence: sure

## A recording that crosses a score loop loses slider moves from the new lap
- where: apps/playground/src/app/useTakes.ts:20 (useTakes)
- scenario: With loop and recording on, start dragging a level near the end of the score, keep moving after it wraps, and release near the start → the take records only the tail of the preceding lap. createTake drops every sample earlier than the previous sample, and the hook keeps feeding the same take after the wrap.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useTakes.ts, apps/playground/src/blits/moves.ts
- size: design
- cause: one monotonically ordered take spans a playhead discontinuity
- confidence: sure

## Editing an announced mark can strand a voice that was already placed
- where: apps/playground/src/app/AnnouncedFields.tsx:52 (AnnouncedFields)
- scenario: Load “marks and hits” and rename or remove the announced beat in Events → the “on beat” voice keeps its unchanged start anchor and waits indefinitely. Group edits guard against edits that lose the last target of an unchanged anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnnouncedFields.tsx
- size: function
- cause: announced-mark edits bypass anchor validation
- confidence: sure

## Deleting a voice bypasses the anchor protection used for deleting a group
- where: apps/playground/src/app/App.tsx:132 (deleteVoice)
- scenario: Load “marks and hits” and delete lead → flash still targets lead's peak and reply still targets coast on the lead tag, so both lose their start placements. Deleting a group that would leave the same kind of dangling anchor is refused.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: voice deletion applies the filtered score without checking unchanged anchors
- confidence: sure

## A picked subject with no successful samples receives the no-selection prompt
- where: apps/playground/src/app/Inspector.tsx:19 (Inspector)
- scenario: Edit a running voice's weight expression so it throws for the picked subject on every read → Player's rebuild clears the samples, and sampleOf discards frames whose full probe throws. The Inspector asks the viewer to click a subject even while it already has a picked subject, and clicking it again cannot supply a sample.
- evidence: read
- severity: low
- fix: apps/playground/src/app/Inspector.tsx
- size: line
- cause: absent samples and absent selection share one empty state
- confidence: sure

## Inspector plot tooltips display internal IDs for voices and groups
- where: apps/playground/src/app/Inspector.tsx:27 (Inspector)
- scenario: Add and name two voices that affect the same subject, then hover their channel or weight traces → ChannelPlot falls back to the series ID, showing a generated UUID (with a voice: prefix on channel traces). The adjacent color strips identify the same voices by their display names.
- evidence: read
- severity: low
- fix: apps/playground/src/app/Inspector.tsx
- size: function
- cause: series provide identity and hue without a display label
- confidence: sure

## The playground freezes a moving pose on window blur without settling it to rest
- where: apps/playground/src/app/App.tsx:71 (App)
- scenario: Switch windows while the default wave is mid-motion → the playback hook cancels the animation frame immediately and leaves the stage at its current pose. CLAUDE.md calls for demo mixes to settle to rest over 400 ms on blur and regain their gain on focus.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/usePlayback.ts
- size: design
- cause: playback blur handling cancels sync without settling the mixes
- confidence: sure

## Files read

apps/playground/src/app/AnnouncedFields.tsx
apps/playground/src/app/App.module.css
apps/playground/src/app/App.tsx
apps/playground/src/app/CompositionControls.tsx
apps/playground/src/app/Inspector.tsx
apps/playground/src/app/freshVoice.ts
apps/playground/src/app/useTakes.ts
apps/playground/src/app/useTracksOpen.ts
<!-- done: 8 findings, files read: 8 -->
