## An unfinished level recording can carry over to another slider edit
- where: apps/playground/src/app/useTakes.ts:14 (useTakes)
- scenario: Start recording a slider drag, then remove the level before the old slider commits, for example through Undo of a level addition while dragging. The old slider unmounts but its take stays keyed by name. Recreate that level and use its slider again, even with recording off. The next commit returns the old take and App writes it into the new level.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/Transport.tsx
- size: design
- cause: pending takes have no cancellation or slider lifetime
- confidence: likely

## Recording a slider drag across a score loop drops the moves after the wrap
- where: apps/playground/src/app/useTakes.ts:21 (useTakes)
- scenario: With Loop and Record on, move a level slider just before the end of the score, keep dragging as it wraps, and release early in the next lap. The hook passes the wrapped score time into the same take, which discards all samples earlier than its last sample. Playing the score again misses the recorded gesture at the beginning of the lap.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/moves.ts, apps/playground/src/app/App.tsx
- size: design
- cause: one take assumes sample times always increase throughout a drag
- confidence: sure

## Deleting a voice can strand an unchanged anchor
- where: apps/playground/src/app/App.tsx:132 (deleteVoice)
- scenario: Anchor voice B's start to voice A's end, then delete A from the Voice tab. The composition keeps B's anchor but its only target is gone, so B stops starting. Deleting a group in the corresponding situation checks for lost targets and refuses the edit.
- evidence: read
- severity: medium
- size: function
- cause: voice deletion skips the anchor validation used for group deletion
- confidence: sure

## Blurring the playground freezes the stage without settling it
- where: apps/playground/src/app/App.tsx:71 (App)
- scenario: Switch away while a looping voice is visibly displaced. The playback hook immediately cancels animation frames and leaves that pose standing. CLAUDE.md requires demos to lower mix gain over 400 ms before stopping and restore it on focus.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/blits/player.ts
- size: function
- cause: blur stops frame sync before a gain transition can run
- confidence: sure

## An authored score marker disappears when its live announcement ages out
- where: apps/playground/src/app/App.tsx:111 (App)
- scenario: Add a mark near the start, then let the debug panel advance the playground mix beyond its retained history. The engine prunes the old announcement and the dotted marker disappears from the score, although the mark is still in the composition and the Events editor. The authored ruler needs the mark even after the runtime event ages out.
- evidence: read
- severity: low
- size: function
- cause: the authored ruler uses only announcements retained by the live mix
- confidence: sure

## Deselecting the stage subject silently plots subject zero in the score
- where: apps/playground/src/app/App.tsx:117 (App)
- scenario: Pick a subject other than zero in a composition with a stagger, then click a blank part of the stage. The Inspector clears its selection, but the score's channel traces switch to subject zero. The README defines these as traces of the picked subject, so clearing the pick should clear the subject-specific traces.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useCourses.ts, apps/playground/src/blits/course.ts
- size: function
- cause: null selection is converted to a real subject index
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
<!-- done: 6 findings, files read: 8 -->
