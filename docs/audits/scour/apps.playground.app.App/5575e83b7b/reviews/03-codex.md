## Stage text reaches its editing limit before the composition limit for supplementary characters
- where: apps/playground/src/app/CompositionControls.tsx:142 (StageControls)
- scenario: Paste 150 supplementary-plane characters such as 😀 into the letters stage → the native input limits the paste to 200 UTF-16 units, allowing only 100 complete characters, although the composition and its loader allow 200 code points.
- evidence: read
- severity: medium
- size: line
- cause: native maxlength uses different units from lettersOf
- confidence: sure

## Level rows can keep labels from a different level list
- where: apps/playground/src/app/CompositionControls.tsx:223 (LevelsPanel)
- scenario: Open a valid composition with a single level named "a\nb" and then open one with two levels named "a" and "b" while the Voice tab stays open → both lists produce the same memo key, so the schema still renders one row with the old label and the second level cannot be edited there.
- evidence: read
- severity: low
- size: line
- cause: ambiguous delimiter in schema memo key
- confidence: sure

## Fault highlights split imported voice IDs at vertical bars
- where: apps/playground/src/app/App.tsx:80 (App)
- scenario: Open a composition with voices "lead|echo" and "echo", then give "lead|echo" an invalid expression → the diagram's fault set contains "lead" and "echo", so it flags the healthy "echo" and misses the failing voice.
- evidence: read
- severity: low
- size: line
- cause: lossy serialization of voice IDs
- confidence: sure

## The score compile leaves its mix unnamed
- where: apps/playground/src/app/App.tsx:118 (App)
- scenario: Open or edit a composition → the score creates a separate mix for placement reads through useScore, which passes only listed: false to compile. The repository requires every demo mix to be named.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useScore.ts
- size: line
- cause: omitted name at score compile
- confidence: sure

## Track sampling leaves the full mix and solo mixes unnamed
- where: apps/playground/src/app/App.tsx:119 (App)
- scenario: Open a composition with voices or pick another subject → coursesOf creates and plays a full mix and one solo per compiled voice throughout the track sampling run without passing a name, contrary to the repository's requirement to name every demo mix.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: line
- cause: omitted name at track compile
- confidence: sure

## Playback keeps advancing during a score scrub
- where: apps/playground/src/app/App.tsx:121 (App)
- scenario: While playing at rate 1, drag the score ruler to an earlier time and keep the pointer still with the button down → the animation frame callback keeps syncing and moves the playhead away from the scrub point. If the loop endpoint is reached, it can wrap during the drag. The repository requires suspending sync during whole-mix scrubs and rebasing when playback resumes.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: design
- cause: scrub gesture does not suspend playback
- confidence: sure

## Copy fallback field swallows composition undo
- where: apps/playground/src/app/undoKeys.ts:13 (keepsOwnUndo)
- scenario: Make a composition edit, use Share with clipboard access denied, and focus the read-only link field to select the URL → Cmd/Ctrl+Z is left to the field even though it has no editable text or undo history, so the composition edit stays in place.
- evidence: read
- severity: low
- size: line
- cause: read-only inputs match editable text selector
- confidence: sure

## An imported voice can share a plot key with the full mix
- where: apps/playground/src/app/Inspector.tsx:59 (Inspector)
- scenario: Open a valid composition with a contributing voice whose id is "mix" → each numeric ChannelPlot receives the same React key for the voice's thin path and the full mix's thick path. Updating the plotted series, such as when that voice stops contributing in the retained window, can reconcile the wrong path.
- evidence: read
- severity: low
- size: line
- cause: fixed mix key shares the voice ID namespace
- confidence: likely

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

<!-- done: 8 findings, files read: 10 -->
