## Blur freezes visible motion instead of settling the playground
- where: apps/playground/src/app/usePlayback.ts:53 (usePlayback)
- scenario: Switch browser tabs while a voice has visibly moved subjects from rest. The blur listener cancels the next frame immediately, leaving the subjects posed where they were. CLAUDE.md requires a 400 ms mix gain fade to rest before suspension and a fade back on focus.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: blur directly suspends syncing
- confidence: sure

## Mark and hit editing clamps timestamps that the engine accepts
- where: apps/playground/src/app/MarksFields.tsx:41 (atIn)
- scenario: On a 1000 ms patch, enter a hit or mark at 999.5 ms. The editor caps it at 999 ms even though inPass accepts every finite nonnegative timestamp strictly below 1000. A valid fractional timestamp loaded from a composition becomes impossible to restore through the editor after moving it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exclusive endpoint treated as integer milliseconds
- confidence: sure

## Navigating between editors forgets a voice's saved pass count
- where: apps/playground/src/app/VoicePanel.tsx:257 (VoicePanel)
- scenario: Set a voice to three passes and turn Repeat on. Select a different voice, return to the first, then turn Repeat off. VoiceColumn keys the panel by the selected voice ID, so changing selection destroys the map and Repeat off restores one pass instead of the three promised by the control.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: pass counts stored in a selection-scoped component
- confidence: sure

## The voice rate control can drop a child from its span
- where: apps/playground/src/app/VoicePanel.tsx:65 (SCHEMA)
- scenario: Put a finite, unblended keys voice under a span, then set the voice's rate to −1. The panel writes that rate and rebuilds. The engine refuses to cue a span child backward, so the voice disappears and its siblings are fitted without it. The authoring control should constrain the cue rate under a span.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice rate range ignores span ownership
- confidence: sure

## The group kind picker offers conversions that silently fail for blends
- where: apps/playground/src/app/GroupPanel.tsx:50 (KindRow)
- scenario: Put two finite voices of one blended role under an owner and choose span. The picker enables span because the owner runs forward and has no incompatible patch or child group. setGroup creates a span with the default order and rejects the conversion because the blend requires together. The selection silently stays owner even though the picker presents span as available.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: available kinds use only part of the conversion checks
- confidence: sure

## A blended voice with an out-of-range hit hides the reason its blend stopped
- where: apps/playground/src/app/VoicePanel.tsx:56 (LOOSE)
- scenario: Shorten one blend member's pass below a hit on that member. cueAll omits the entire blend and reports a hits error on that member. Selecting the faulty voice shows no cue diagnostic or invalid state on the hits summary. The cause is visible only after reopening the hits dialog.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blend hit errors omitted from panel error routing
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/usePlayback.ts

<!-- done: 6 findings, files read: 6 -->
