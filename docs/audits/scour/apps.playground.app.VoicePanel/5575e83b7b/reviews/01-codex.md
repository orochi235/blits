## Converting a backward owner to a span leaves it unplayable
- where: apps/playground/src/app/GroupPanel.tsx:151 (written)
- scenario: Set a childless owner's rate to -1 and select span. The switch succeeds and keeps -1, so the compiler refuses the new span. The kind selector should prevent the incompatible change or produce a valid span.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: kind change preserves an incompatible rate
- confidence: sure

## The owner picker cannot select or detach a group with an empty ID
- where: apps/playground/src/app/OwnerField.tsx:7 (OwnerRow)
- scenario: Import a valid composition with an owner group whose id is the empty string. The group and the mix get identical option values. Selecting that group writes null through either panel, and an existing member with that owner appears to have the same selection as a top-level voice.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoicePanel.tsx, apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: mix sentinel collides with a valid group ID
- confidence: sure

## Reopening a finite loop after Repeat loses its pass count
- where: apps/playground/src/app/VoicePanel.tsx:181 (written)
- scenario: Set passes to 4, turn Repeat on, then turn it off. The voice now plays once. The passes control also displays 1 while Repeat is on, so the previous finite setting is lost across the toggle.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: infinite loop overwrites the finite setting
- confidence: sure

## Nested drafting records edits before the outer draft ends
- where: apps/playground/src/app/edits.ts:49 (createEdits)
- scenario: Call drafting with a callback that calls drafting and then calls set again. After the inner callback returns, the second set records an undo entry even though the outer callback is still active and promises to route every set to draft.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nested call resets routing flag
- confidence: sure

## Fold state retains IDs from every composition opened
- where: apps/playground/src/app/useScore.ts:16 (useScore)
- scenario: Open a succession of compositions containing different groups and fold a group in each. Each old ID remains in the set, which grows for the life of the app. Loading another composition that reuses an old ID also gives its unrelated group the old fold state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: folds are never reconciled with the current composition
- confidence: sure

## From current can disable any voice that uses a non-keys patch
- where: apps/playground/src/app/VoicePanel.tsx:101 (SCHEMA)
- scenario: Select a wave voice and turn on from current. The panel writes the flag, but the engine's cue check requires a keys patch and the voice disappears from playback. The control should prevent writing the flag for an incompatible patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: control ignores the patch form
- confidence: sure

## Repeat can make a working span member disappear
- where: apps/playground/src/app/VoicePanel.tsx:64 (SCHEMA)
- scenario: Put a finite keys voice in a span and toggle Repeat. The panel writes an infinite loop and cueGroups.spanRefusals rejects the voice, even though joinGroup converts infinite loops to finite loops when joining that same span. The panel should prevent enabling an infinite loop for a span member.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Repeat ignores span membership
- confidence: sure

## Span membership hides a group's supported end anchor
- where: apps/playground/src/app/GroupPanel.tsx:108 (schemaOf)
- scenario: Give a span an end anchor and place it under another span. The join preserves the end anchor and spanRefusals rejects only start and in anchors, but the panel hides the only anchor editor. The user should be able to view, edit, or clear the supported end anchor while the group stays nested.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: whole anchor row hidden for a start-only restriction
- confidence: sure

## Start controls accept edits that a start anchor overrides
- where: apps/playground/src/app/VoicePanel.tsx:58 (SCHEMA)
- scenario: Give a top-level voice or group an anchor with start or in and change its numeric start. The control accepts the edit, but specOf or groupSpecOf deletes the numeric start before cueing, so playback timing does not move. The panel should indicate that the anchor controls start and disable the overridden control.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: start availability ignores placement anchors
- confidence: sure

## A hit or mark at the end of a pass prevents the voice from cueing
- where: apps/playground/src/app/MarksFields.tsx:65 (HitsDialog)
- scenario: Edit a 400 ms keys voice, add a hit at 400 ms, and press Done. The dialog accepts it but checkHits rejects the entire voice at cue because the valid interval excludes 400. The marks dialog at line 132 makes the same mistake for mark times. These inputs should be caught in the editor before it replaces a playable spec.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: timing inputs validate only the lower bound
- confidence: sure

## The marks dialog misstates when a loop reaches a custom mark
- where: apps/playground/src/app/MarksFields.tsx:195 (marksNodes)
- scenario: In a two-pass 400 ms voice, put a mark at 100 ms and set seek to 250 ms. The engine reaches the mark on the next pass, at voice time 500 ms, but the dialog says marks are reached on the first pass. The note should describe the first reachable pass.
- evidence: read
- severity: low
- fix:
- size: line
- cause: note omits the starting seek
- confidence: sure

## Opening a link during a pending draft loses the visible edit from undo
- where: apps/playground/src/app/useComposition.ts:43 (useComposition)
- scenario: While a control draft is showing, navigate to a valid shared hash before the draft settles. The hash handler sends the replacement straight to edits.set, whose undo baseline is the state before the draft. Undoing the link therefore also undoes the draft that was visible when the link opened. Settle the draft first so undo restores the composition the link replaced.
- evidence: read
- severity: low
- fix:
- size: line
- cause: opening a link consumes the draft's undo baseline
- confidence: sure

## The score preview creates an unnamed mix
- where: apps/playground/src/app/useScore.ts:17 (useScore)
- scenario: Open the playground and render the score. Its compile call omits name, so compile makes an unnamed mix and immediately removes it from the debug panel. CLAUDE.md requires every demo mix to be named so the panel can list it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unnamed unlisted preview compile
- confidence: sure

## Files read

apps/playground/src/app/GroupPanel.tsx
apps/playground/src/app/HintsFields.tsx
apps/playground/src/app/MarksFields.tsx
apps/playground/src/app/OwnerField.tsx
apps/playground/src/app/VoicePanel.tsx
apps/playground/src/app/edits.ts
apps/playground/src/app/useComposition.ts
apps/playground/src/app/useScore.ts

<!-- done: 13 findings, files read: 8 -->
