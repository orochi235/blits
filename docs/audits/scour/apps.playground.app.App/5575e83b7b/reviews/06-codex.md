## Track visibility is read outside the lab that owns its storage
- where: apps/playground/src/app/App.tsx:115 (App)
- scenario: Click Hide tracks and reload the playground. The hook requests lab-scoped persistence, but it runs in App above the Lab returned by App. It cannot see the blits-playground storage context that the pane-size hooks inside Layout receive.
- evidence: read
- severity: medium
- size: design
- cause: lab-scoped hook above its provider
- confidence: sure

## Deleting a voice can leave another voice waiting on a missing target
- where: apps/playground/src/app/App.tsx:132 (deleteVoice)
- scenario: Anchor a voice to the start of a second voice by name, then delete that second voice. The handler commits the deletion and leaves the named anchor behind. The dependent voice loses its resolved start. Group deletion checks for a lost anchor before committing the equivalent edit.
- evidence: read
- severity: medium
- size: function
- cause: voice deletion bypasses anchor validation
- confidence: sure

## Opening another score can retain the previous score’s selected voice
- where: apps/playground/src/app/App.tsx:123 (App)
- scenario: Select a voice, open a file made by exporting and editing the same composition, and keep the voice ID in the file. The file-open path retains the selection and the inspector immediately targets the same ID in the newly opened score. Opening the identical composition through the preset path resets selection. Undo across an opening can also make an old selection reappear.
- evidence: read
- severity: low
- size: function
- cause: selection reset lives only in the preset handler
- confidence: sure

## The playground freezes abruptly when its window loses focus
- where: apps/playground/src/app/App.tsx:71 (App)
- scenario: While a visible stage animation plays, focus another window. The playback hook cancels the frame loop immediately, leaving the moving pose on screen. The repository requires a demo to settle its mixes over 400 ms before stopping and to bring them back on focus.
- evidence: read
- severity: low
- fix: apps/playground/src/app/usePlayback.ts
- size: function
- cause: blur stops syncing without settling mix gain
- confidence: sure

## A recording can write one composition’s slider samples into another
- where: apps/playground/src/app/useTakes.ts:12 (useTakes)
- scenario: Open a file that is still being read, then start a recording drag on a level the file also contains under the same name. If the file opens before the drag finishes, the toolbar keeps that named control, and releasing it commits samples collected against the old score into the newly opened file. The same drag must not transfer automation across openings.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: pending takes keyed only by level name
- confidence: sure

## Recording across a lap silently drops the start of the next lap
- where: apps/playground/src/app/useTakes.ts:20 (useTakes)
- scenario: With looping and recording on, start a level drag near the end of a short score, drag across the wrap, and release early in the next lap. The hook sends both laps to the same take. createTake discards all of the new lap's timestamps because they are below the last timestamp in the previous lap, and release then drops the live override. Playback at the start has none of the new values heard there during the drag.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/moves.ts
- size: design
- cause: one monotonic take spans a backward playhead jump
- confidence: sure

## The plots’ playhead stops at the last sample when the stage faults
- where: apps/playground/src/app/Inspector.tsx:23 (Inspector)
- scenario: While plotting a selected subject, use a function patch that works until a given time and then throws. The player keeps advancing its score clock and stops recording samples of that subject. The displayed plots keep their cursor at the last successful sample and show it as the current reading, even as the transport moves on. The cursor should follow the player on the plots’ lap-aware time axis.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: newest successful sample doubles as the live plot clock
- confidence: sure

## The announced-mark example omits the score requirement
- where: apps/playground/src/app/AnnouncedFields.tsx:38 (marksSchema)
- scenario: Add the default unscored beat, give a top-level voice a named score, and paste the panel's start-anchor example. A plain name only looks for announcements on the voice's own score, so the voice stays pending after the unscored beat. The panel describes the example as working for a top-level voice without saying that the example requires the default score.
- evidence: read
- severity: low
- size: line
- cause: help text omits anchor lookup scope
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
