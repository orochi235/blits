## The stage text field enforces a smaller limit for supplementary characters
- where: apps/playground/src/app/CompositionControls.tsx:142 (StageControls)
- scenario: Paste a string of MAX_TEXT emoji, each represented by one supplementary code point. Native maxLength counts UTF-16 code units and cuts off input before the code-point limit that lettersOf and load both allow.
- evidence: read
- severity: medium
- size: line
- cause: UTF-16 input limit for a code-point budget
- confidence: sure

## Fault indicators split imported voice IDs containing a pipe
- where: apps/playground/src/app/App.tsx:80 (App)
- scenario: Import a voice with ID `lead|sweep` and give it a compiling error. The faulted set contains `lead` and `sweep`, so the broken diagram node misses its indicator and a healthy node with either shorter ID can receive one.
- evidence: read
- severity: low
- size: line
- cause: unescaped delimiter in fault IDs
- confidence: sure

## An earlier clipboard request can replace the latest share result
- where: apps/playground/src/app/App.tsx:151 (copyLink)
- scenario: Start a share, edit the composition and share again while the first clipboard write remains pending. If the earlier request rejects after the newer result arrives, it replaces the current share notice or fallback with the old composition URL.
- evidence: read
- severity: low
- size: function
- cause: unguarded asynchronous completion
- confidence: likely

## A loaded voice can collide with the mix series in channel plots
- where: apps/playground/src/app/Inspector.tsx:59 (Inspector)
- scenario: Load a JSON composition with a voice whose ID is `mix` and let it give the picked subject positive weight. Each scalar plot receives both the solo and the full mix under React key `mix`, so reconciliation has duplicate keys when those series are inserted or removed.
- evidence: read
- severity: low
- size: line
- cause: synthetic key shares the authored ID namespace
- confidence: sure

## The header clips composition controls on narrow screens
- where: apps/playground/src/app/Rows.module.css:38 (.bar)
- scenario: Open the playground on a 320px-wide phone. The undo and redo buttons, preset menu, title, and length form one nonwrapping bar with nonshrinking children. The shell can move that bar to another line only as a unit, and its header clips horizontal overflow, leaving right-hand fields out of reach.
- evidence: read
- severity: medium
- size: line
- cause: nonwrapping control bar inside a clipped header
- confidence: sure

## The paused playhead stays past the new end when the composition is shortened
- where: apps/playground/src/app/App.tsx:101 (App)
- scenario: Pause at 4,000 ms, then set the composition's length to 2,000 ms. The edit effect rebuilds at the old mix time, so the stage and transport keep showing 4,000 ms even though the score now ends at 2,000 ms and the playback hook is idle.
- evidence: read
- severity: medium
- size: function
- cause: rebuild preserves an out-of-range playhead
- confidence: sure

## Scrubbing the score leaves the transport advancing between pointer events
- where: apps/playground/src/app/App.tsx:121 (scrub)
- scenario: While playing, drag the score ruler backwards and hold the pointer still. The scrub callback seeks once and the animation callback keeps syncing, so the playhead runs away from the held position before the drag ends. CLAUDE.md requires stopping sync during a whole-mix scrub and rebasing on resume.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: design
- cause: scrub gestures have no playback lifecycle
- confidence: sure

## The score and track preview paths create unnamed mixes
- where: apps/playground/src/app/App.tsx:118 (App)
- scenario: Open the playground or edit the composition. The score and course builds omit the name passed to the main player build, and the course path compiles and advances an unnamed full mix and unnamed solos. CLAUDE.md requires every demo mix to have a name.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useScore.ts, apps/playground/src/blits/course.ts
- size: line
- cause: preview compile calls omit mix names
- confidence: sure

## Looping computes the next lap in the animation callback
- where: apps/playground/src/app/App.tsx:67 (App)
- scenario: Play the default looping score to its end. The playback hook computes the next playhead with a modulo in the frame callback and seeks there. CLAUDE.md requires looping motion to be expressed through blits and limits the frame loop to syncing, probing, and drawing.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/usePlayback.ts, apps/playground/src/blits/player.ts
- size: design
- cause: host-frame loop controls the lap
- confidence: sure

## A fallback share URL swallows composition undo when focused
- where: apps/playground/src/app/undoKeys.ts:5 (keepsOwnUndo)
- scenario: Deny clipboard access, click the read-only share URL to select it, and press Mod+Z. The generic input matcher reserves the combination for native text undo even though the field cannot be edited, so the composition edit stays applied.
- evidence: read
- severity: low
- size: line
- cause: read-only controls match the editable text selector
- confidence: sure

## A new mark can be scheduled beyond the score end
- where: apps/playground/src/app/AnnouncedFields.tsx:56 (AnnouncedFields)
- scenario: Set the composition length to 500 ms, use Add mark, and try the displayed `beat` anchor example. The new mark is fixed at 1,000 ms. Ordinary playback wraps or stops before the mark and the score ruler excludes it, so the example cannot start during normal playback until its time is edited.
- evidence: read
- severity: low
- size: line
- cause: default mark time ignores score length
- confidence: sure

## Replacing a composition can leave the levels panel with the previous field schema
- where: apps/playground/src/app/CompositionControls.tsx:223 (LevelsPanel)
- scenario: In the Voice tab, replace a composition with two levels named `low` and `high` by importing one level named `low\nhigh` with a literal newline. The loader accepts both name lists and the joined memo key is identical. The old two-group schema is rendered against the new one-group config, leaving obsolete controls and labels.
- evidence: read
- severity: low
- size: line
- cause: ambiguous delimiter in schema memo key
- confidence: sure

## The playground skips the required focus-loss settling
- where: apps/playground/src/app/App.tsx:67 (App)
- scenario: Play a voice that moves the stage and focus another window while the playground remains visible. The stage keeps moving if animation callbacks continue, or holds the last pose if callbacks are suspended. Neither path performs the fade and settle on focus loss that CLAUDE.md requires.
- evidence: read
- severity: low
- fix: apps/playground/src/app/usePlayback.ts
- size: design
- cause: playback lifecycle ignores window focus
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

<!-- done: 13 findings, files read: 10 -->
