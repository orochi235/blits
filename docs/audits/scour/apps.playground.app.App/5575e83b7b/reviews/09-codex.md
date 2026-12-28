## The playground stops syncing on blur without settling its mixes
- where: apps/playground/src/app/App.tsx:71 (App)
- scenario: Play a composition with an active voice and switch browser windows → the playback hook cancels the pending frame immediately, leaving the mix at full gain. CLAUDE.md requires the demo to settle its mixes over 400 ms before stopping and bring their gain back up on focus.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts
- size: function
- cause: focus handlers stop and start frames without a gain settle
- confidence: sure

## Hide tracks resets on reload
- where: apps/playground/src/app/App.tsx:115 (App)
- scenario: Click Hide tracks, then reload → the tracks are open again. The hook runs in App above the Lab it returns, so LabKit's persistence context is absent and usePersistedState falls back to component-local state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the persisted hook runs outside its provider
- confidence: sure

## A canceled level drag is saved by the next drag
- where: apps/playground/src/app/useTakes.ts:14 (useTakes)
- scenario: Enable recording during playback, drag a level, and press Escape. The slider restores its starting value through onInput and calls onCancel without onChange. Drag the same level again and release → the next committed take includes the canceled samples and overwrites existing automation over the entire combined span.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/Transport.tsx
- size: function
- cause: the recording path only clears a take on commit
- confidence: sure

## Deleting a voice can strand another clip's anchor
- where: apps/playground/src/app/App.tsx:132 (App.deleteVoice)
- scenario: Open the anchors preset and delete intro → both loses the after-intro leg of its all anchor and never starts, so pair and outro also wait. Deleting a group with a dependent clip is blocked, while deleting a voice bypasses the same dependency check.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/SpecFields.tsx, apps/playground/src/blits/anchor.ts
- size: function
- cause: voice deletion bypasses anchor validation
- confidence: sure

## Renaming or removing an announced mark can strand its dependent clips
- where: apps/playground/src/app/AnnouncedFields.tsx:52 (AnnouncedFields)
- scenario: Open marks and hits, then rename beat in Events to downbeat or remove it → on beat still waits for beat and never starts. The mark edit succeeds silently, unlike deleting a group that another clip depends on.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: mark edits bypass anchor validation
- confidence: sure

## Inspector hover labels expose internal IDs instead of clip names
- where: apps/playground/src/app/Inspector.tsx:27 (Inspector), apps/playground/src/app/Inspector.tsx:64 (Inspector)
- scenario: Add a voice and hover its scalar or weight trace → the tooltip shows its generated UUID, prefixed by voice: on scalar plots, rather than the name shown on the score and color strip. Renaming the voice leaves these tooltips unchanged.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: plot series omit their display labels
- confidence: sure

## The score shows subject zero's channel tracks after the subject is deselected
- where: apps/playground/src/app/App.tsx:117 (App)
- scenario: Open a preset whose voices vary by subject, then click empty space sufficiently far from a subject on the stage → the inspector clears its selection, while the score still draws individual channel traces for subject zero without identifying that fallback. The score's channel traces are documented as coming from the picked subject.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useCourses.ts
- size: function
- cause: an absent subject is replaced with index zero for track projection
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

<!-- done: 7 findings, files read: 8 -->
