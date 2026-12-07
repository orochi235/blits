## The stage text field rejects valid text containing supplementary characters
- where: apps/playground/src/app/CompositionControls.tsx:142 (StageControls)
- scenario: Paste 150 supplementary-plane characters into the letters stage → the input's length limit permits only 100, although the stage editor and the composition loader both permit up to 200 code points.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: UTF-16 input limit applied to a code-point limit
- confidence: sure

## Diagram error badges split voice IDs containing a pipe
- where: apps/playground/src/app/App.tsx:80 (App)
- scenario: Open a composition with voice ID `lead|echo` and an invalid patch on that voice → the fault set contains `lead` and `echo` instead of `lead|echo`, so the actual voice loses its badge and unrelated voices with those IDs can gain one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unescaped delimiter in fault cache key
- confidence: sure

## Live level changes leave the stage and plots frozen while paused
- where: apps/playground/src/app/App.tsx:280 (App)
- scenario: Pause on a frame with a voice whose weight reads a level, then move that level's slider → the slider changes but the stage and sampled plots still show the previous weight until the player advances or otherwise rereads the frame. The control should apply to the frame on screen.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: rerender without refreshing player columns and samples
- confidence: sure

## A rejected share link opens with its error hidden in another tab
- where: apps/playground/src/app/App.tsx:76 (App)
- scenario: Open a share URL whose composition is refused → the app shows its current composition on the default Plots tab and provides no visible indication that loading failed. The notice is inside the Voice tab, where it is only visible after switching tabs.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: link error rendered inside an inactive tab
- confidence: sure

## A narrow header clips composition controls
- where: apps/playground/src/app/Rows.module.css:38 (.bar)
- scenario: Open the playground in a 375 px viewport → undo, redo, preset, title, and length form one inflexible row wider than the header. The shell clips horizontal overflow, so controls at the end cannot be reached visually. The controls should fit or flow onto additional rows.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonwrapping row inside a clipping header
- confidence: sure

## A voice with ID mix can leave an extra line in the inspector after a preceding voice is deleted
- where: apps/playground/src/app/Inspector.tsx:59 (Inspector)
- scenario: Import two active voices in order `lead`, `mix`, then delete `lead` → the old solo and full-mix SVG paths share the key `mix`. React's keyed reconciliation can reuse the last of those paths and insert another while leaving the earlier path behind. Each series needs a distinct key.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed mix key shares the imported voice ID namespace
- confidence: likely

## Composition undo is swallowed while the read-only share link has focus
- where: apps/playground/src/app/undoKeys.ts:2 (keepsOwnUndo)
- scenario: When the clipboard is unavailable, open the manual-copy field, focus it, and press Ctrl/Cmd+Z after making a composition edit → the field has no text edits to undo, but the shortcut never reaches composition history.
- evidence: read
- severity: low
- fix:
- size: line
- cause: text selector includes read-only inputs
- confidence: sure

## Different level names can leave the old panel schema active
- where: apps/playground/src/app/CompositionControls.tsx:223 (LevelsPanel)
- scenario: With the Levels panel mounted, open a file with level names `a` and `b\nc` over a composition with level names `a\nb` and `c` (each escaped newline represents a literal newline) → the level values update but the group captions, accessible field names, and remove labels still describe the previous composition. Both name lists produce the same memo key.
- evidence: read
- severity: low
- fix:
- size: line
- cause: non-injective newline join used as schema key
- confidence: sure

## Shrinking a level's range can leave playback outside that range
- where: apps/playground/src/app/CompositionControls.tsx:233 (LevelsPanel)
- scenario: Keep a level's authored value at 0, move its live slider to 1, then edit its maximum from 1 to 0.5 → the rebuild retains the live value of 1 because the authored value is still 0. The slider thumb clamps to 0.5 while its readout and the mix still use 1. An authored range change should reconcile the retained slider value with the new bounds.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: retained level overrides ignore updated bounds
- confidence: sure

## Collapsing score tracks still runs their full offline preview after edits
- where: apps/playground/src/app/App.tsx:119 (App)
- scenario: Collapse score tracks and edit a long composition with several voices → the render still compiles and synchronously simulates all preview frames for the full mix and every solo, including pulls over every subject. Typing and changing the stage still wait for the hidden preview computation.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: preview computation is independent of track visibility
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

<!-- done: 10 findings, files read: 10 -->
