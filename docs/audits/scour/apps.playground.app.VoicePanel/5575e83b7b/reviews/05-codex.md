## Converting a backward owner to a span takes the whole group out of playback
- where: apps/playground/src/app/GroupPanel.tsx:151 (written)
- scenario: Set an owner's rate to -1, then change its kind to span. The panel retains -1 and the compiler rejects the span, so its children disappear from playback too. The kind change should leave a valid span rate or require correcting the rate before conversion.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: kind change preserves an incompatible rate
- confidence: sure

## Nested spans cannot edit their valid end anchors
- where: apps/playground/src/app/GroupPanel.tsx:108 (schemaOf)
- scenario: Give a span an end anchor and join it under another span. The join preserves the end anchor and the compiler still uses it, but the panel hides the entire anchor editor, making the active anchor impossible to inspect, change, or clear there.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: start-anchor restriction hides the entire anchor field
- confidence: sure

## Add mark can create a duplicate that Done silently omits
- where: apps/playground/src/app/MarksFields.tsx:100 (MarksDialog)
- scenario: With one draft mark named ` mark2 `, click Add mark. The generated name is `mark2` because the allocator compares the untrimmed names. Validation compares trimmed names, so Done omits the newly added mark.
- evidence: read
- severity: low
- fix:
- size: line
- cause: name allocator and validator normalize differently
- confidence: sure

## A valid group with an empty ID cannot be selected as an owner
- where: apps/playground/src/app/OwnerField.tsx:29 (OwnerRow)
- scenario: Open a composition containing a group with ID `""` and a voice owned by it. The loader accepts that ID, but the owner selector gives both the group and the mix the same value. Selecting the group routes to null, so it cannot be assigned through the panel.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: owner ID collides with the no-owner sentinel
- confidence: sure

## The start control accepts edits that an active start anchor overrides
- where: apps/playground/src/app/VoicePanel.tsx:58 (SCHEMA)
- scenario: Give a top-level voice a start anchor of 1000 ms and then use the start row to set 2000 ms. The row shows the new value while playback still starts at 1000 ms, because the compiler removes the explicit start when the anchor places it. The row should expose that the anchor controls start. The group panel has the same conflict.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: row availability checks span ownership only
- confidence: sure

## Entering a fractional pass count changes the requested duration
- where: apps/playground/src/app/VoicePanel.tsx:182 (written)
- scenario: Enter 1.5 passes for a 1000 ms keyframed voice. The panel writes 2, so the voice plays for 2000 ms. Blits supports fractional passes and would end the voice at 1500 ms, as it does when the same value is loaded from a composition.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: integer rounding of supported fractional pass counts
- confidence: sure

## Enabling Repeat under a span removes a finite voice from playback
- where: apps/playground/src/app/VoicePanel.tsx:64 (SCHEMA)
- scenario: Join a finite keyframed voice to a span, then turn on Repeat. Joining normalizes infinite loops to one pass, but the panel still offers Repeat under the span and writes an infinite loop. The compiler then refuses to cue the voice.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: repeat toggle ignores the span's finite-child constraint
- confidence: sure

## The marks dialog accepts a time that prevents the voice from cueing
- where: apps/playground/src/app/MarksFields.tsx:90 (marksOf)
- scenario: In a 1000 ms keyframed voice, add a mark named peak at 1500 ms and click Done. The dialog shows no fault and saves it, then blits rejects the entire voice because an inner mark must be within a pass. The dialog should identify the invalid time before committing it.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: mark validation checks names without checking pass length
- confidence: sure

## The hits dialog accepts a time that prevents the voice from cueing
- where: apps/playground/src/app/MarksFields.tsx:183 (marksNodes)
- scenario: Add a hit at 1500 ms to a 1000 ms keyframed voice and click Done. The dialog saves it and blits rejects the voice because a hit must fall within a pass. The dialog should identify the invalid hit before writing it.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: hit commit checks list length without checking pass length
- confidence: sure

## An inner drafting call ends the outer drafting scope
- where: apps/playground/src/app/edits.ts:48 (drafting)
- scenario: Starting at 0, run an outer drafting callback that calls another drafting callback to set 1, then sets 2 before the outer callback returns. The inner finally clears the flag, so set(2) immediately records history. The outer scope promises to leave both writes as drafts until settled.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nested drafting fails to restore prior routing state
- confidence: sure

## Shared links drop the current playground query parameters
- where: apps/playground/src/app/useComposition.ts:56 (useComposition)
- scenario: Open the playground with ?panel and copy its shared link. Opening the copied URL restores the composition without the panel query, even though the incoming-link cleanup preserves the query when it removes the hash.
- evidence: read
- severity: low
- fix:
- size: line
- cause: URL construction omits location.search
- confidence: sure

## Score folds retain deleted group IDs without a bound
- where: apps/playground/src/app/useScore.ts:16 (useScore)
- scenario: Repeatedly create a group, fold it, and delete it. The group allocator generates a fresh ID each time and the hook keeps every folded ID, including IDs that have aged out of undo history. The set can grow for the lifetime of the playground despite the composition's group limit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fold state only removes IDs on explicit unfold
- confidence: sure

## The score compile creates an unnamed mix and removes it from the debug panel
- where: apps/playground/src/app/useScore.ts:17 (useScore)
- scenario: Open the playground with ?panel and inspect the mix used to place score clips. The score compile supplies no name and explicitly unregisters the mix, so that mix cannot be inspected. CLAUDE.md requires every demo mix to be named so the panel lists it.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: score compile opts out of mix naming and registration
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
