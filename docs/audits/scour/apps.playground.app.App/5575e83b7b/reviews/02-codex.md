## Voice IDs containing a pipe lose their error indicator
- where: apps/playground/src/app/App.tsx:80 (App)
- scenario: Import a composition with a voice ID of `lead|echo` and an invalid patch on that voice → the diagram receives separate fault IDs `lead` and `echo`, so it misses the failed voice and can flag unrelated voices instead.
- evidence: read
- severity: low
- fix:
- size: line
- cause: lossy delimiter encoding of unrestricted IDs
- confidence: sure

## Invalid shared links are silent on the default tab
- where: apps/playground/src/app/App.tsx:195 (App)
- scenario: Open a shared URL containing a truncated composition hash → the playground shows the saved or default composition with the plots tab selected. The error is rendered only in the voice tab, so the visitor sees no explanation that the shared composition failed to open.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: page-level error scoped to the voice tab
- confidence: sure

## Transport level changes leave the paused preview stale
- where: apps/playground/src/app/App.tsx:280 (App)
- scenario: Pause playback with a voice driven by a level, then move its transport slider → the slider shows the new value, but the stage and inspector keep the old pose until a sync or another operation pulls and records a frame. The slider should update the preview at the paused playhead.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: level update skips frame readback and sample notification
- confidence: sure

## The stage text field cuts short valid text containing supplementary characters
- where: apps/playground/src/app/CompositionControls.tsx:142 (StageControls)
- scenario: On a letters stage, enter 101 supplementary-plane emoji → the native input enforces 200 UTF-16 code units and stops accepting them at 100, although the stage editor and loader allow 200 code points.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: native input limit uses different units from the composition limit
- confidence: sure

## Opening a composition can leave the previous level names in the controls
- where: apps/playground/src/app/CompositionControls.tsx:223 (LevelsPanel)
- scenario: Open a saved composition with level names `a` and `b\nc`, then open one with `a\nb` and `c` while the levels panel stays mounted → both name lists produce the same memo key. The panel keeps the previous headings, accessible names, and remove button labels while actions operate on the new levels.
- evidence: read
- severity: low
- fix:
- size: line
- cause: lossy delimiter encoding of level names
- confidence: sure

## Shortening a paused composition leaves its playhead outside the score
- where: apps/playground/src/app/App.tsx:101 (App)
- scenario: Pause, scrub to 3000 ms, then set the composition length to 1000 ms → the rebuild replays to 3000 ms, so the stage and clock remain at a time outside the edited score and the score's playhead line is drawn beyond its right edge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rebuild preserves time without enforcing the edited duration
- confidence: sure

## A live level value can exceed its newly edited bounds
- where: apps/playground/src/app/App.tsx:100 (App)
- scenario: Set a 0–1 level with an authored value of 0 to 0.9 using its transport slider, then edit the maximum to 0.5. The authored value stays 0, so the rebuild reapplies 0.9 to expressions even though the slider can now only represent values through 0.5.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: retained slider overrides ignore changes to level bounds
- confidence: sure

## Debug panel seeks do not redraw the paused playground
- where: apps/playground/src/app/App.tsx:67 (App)
- scenario: Pause using the playground transport, then use the debug panel to seek its mix to a different pose → the mix moves, but the playground's stage and playhead remain stale because the paused playback hook has canceled its frame callback. CLAUDE.md requires panel seeks to move what is on screen.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/blits/player.ts
- size: function
- cause: observation of panel clock changes depends on host playback
- confidence: sure

## The announced-mark example fails for voices inside owner groups
- where: apps/playground/src/app/AnnouncedFields.tsx:38 (marksSchema)
- scenario: Add the default unscored `beat` mark and apply the displayed anchor to a voice in an owner group → the engine excludes unscored host announcements from that voice's sibling lookup, so the mark does not start the voice. The instruction should specify the scope in which the example works.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: anchor help omits the mark's lookup scope
- confidence: sure

## A read-only share field swallows composition undo and redo
- where: apps/playground/src/app/undoKeys.ts:13 (keepsOwnUndo)
- scenario: When clipboard writing is denied, focus the read-only URL field to copy the link, then press Ctrl+Z or Cmd+Z → the global shortcut gives the field priority, but the field has no text edits to undo. The composition history is skipped.
- evidence: read
- severity: low
- fix:
- size: line
- cause: input selector ignores read-only state
- confidence: sure

## An imported voice can share the inspector mix trace's React key
- where: apps/playground/src/app/Inspector.tsx:59 (Inspector)
- scenario: Load a composition with an active voice whose ID is `mix` → its solo path and the full mixed path receive the same React key. As active solos enter or leave the plot window, React cannot distinguish the two traces reliably.
- evidence: read
- severity: low
- fix:
- size: line
- cause: synthetic series key shares the imported ID namespace
- confidence: likely

## Header controls overflow on narrow viewports
- where: apps/playground/src/app/Rows.module.css:38 (.bar)
- scenario: Open the playground in a phone-width viewport → the undo and redo controls, preset picker, title and length fields all have to fit on one rigid flex line. Their combined intrinsic width pushes controls past the right edge.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: header bar cannot wrap or shrink its children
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

<!-- done: 12 findings, files read: 10 -->
