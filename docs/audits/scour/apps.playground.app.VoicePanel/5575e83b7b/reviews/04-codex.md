## Switching a backward owner to a span leaves the group unable to cue
- where: apps/playground/src/app/GroupPanel.tsx:151 (written)
- scenario: Set an owner's rate to -1 and choose span while it holds only voices. The kind switch keeps -1, and groupSpecOf refuses the span, taking the group and its children out of playback. The kind control should prevent the invalid conversion or apply a valid span rate as part of it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: line
- cause: kind switch carries over an owner-only rate
- confidence: sure

## Nested spans hide editable end anchors
- where: apps/playground/src/app/GroupPanel.tsx:113 (schemaOf)
- scenario: Give a span an anchor with only an out placement, then move it into another span. The move preserves the out placement and spanRefusals only forbids start and in, but the group panel now hides the entire anchor row. The user should be able to see, clear, and edit the valid end placement while the span is nested.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: hiding the entire anchor for a restriction on start placement
- confidence: sure

## Adding a mark can generate a duplicate name that is silently dropped on Done
- where: apps/playground/src/app/MarksFields.tsx:100 (MarksDialog)
- scenario: With one mark, type ` mark2 ` as its name and click add mark. The generated name is `mark2`, which validation immediately marks as taken and Done omits. The generator should skip names that match under the same trimming rule as validation.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: raw-name comparison in the name generator
- confidence: sure

## Nested drafting records an undo step before the outer draft ends
- where: apps/playground/src/app/edits.ts:48 (createEdits.drafting)
- scenario: Run drafting with a set, an inner drafting call with another set, and then a third set in the outer callback. The inner finally disables drafting and the third set records history immediately, so undo can step back before the outer draft settles. Every set in the outer callback should remain a draft.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: nested calls overwrite the routing flag
- confidence: sure

## Fold state grows with every deleted folded group
- where: apps/playground/src/app/useScore.ts:23 (useScore)
- scenario: Fold a group, delete it, and repeat with newly created groups. New groups receive fresh IDs, and deleting a group leaves its ID in the set that each fold action copies. Opening a different composition can also hide unrelated groups that reuse those IDs. Fold state should be scoped to the composition and retain a bounded set of IDs.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fold state retains absent group IDs indefinitely
- confidence: sure

## Owner-to-span conversion can strand a motion child
- where: apps/playground/src/app/GroupPanel.tsx:46 (KindRow)
- scenario: Put a spring voice directly under an owner, then choose span. The kind selector checks for owner-group children only. The edit keeps the spring under the new span, and spanRefusals drops it because it has no finite pass to fit. The kind choice should account for children that cannot be converted into span members.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: incomplete child compatibility check
- confidence: sure

## A hit can be saved at a time that disables the voice
- where: apps/playground/src/app/MarksFields.tsx:65 (HitsDialog)
- scenario: On a 500 ms wave, add a hit and enter 500 ms. Done saves it, and the engine rejects the entire cue because hits must be strictly inside a finite pass. The dialog should flag the upper bound before saving and let the user correct the entry.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the hit editor only enforces the lower bound
- confidence: sure

## A named mark can be saved at a time that disables the voice
- where: apps/playground/src/app/MarksFields.tsx:115 (MarksDialog)
- scenario: On a 500 ms wave, add a mark named peak at 500 ms. The row reports no fault, Done saves it, and the engine rejects the cue since that time falls outside the pass. Mark validation should include the finite pass bound as well as the name.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: mark validation ignores the voice's pass duration
- confidence: sure

## Pass count displays an active finite value while the voice loops forever
- where: apps/playground/src/app/VoicePanel.tsx:65 (SCHEMA)
- scenario: Set a voice to three passes, then turn repeat on. The editable passes control displays 1 while playback is infinite. Turning repeat off also returns to one pass because the previous count was replaced by true. The panel should represent the active loop mode unambiguously and avoid presenting an arbitrary finite pass count as active.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: an unconditional finite-pass field for mutually exclusive loop modes
- confidence: sure

## An empty group ID collides with the mix option in the owner picker
- where: apps/playground/src/app/OwnerField.tsx:7 (OwnerRow)
- scenario: Open a composition JSON with an otherwise valid top-level group whose id is the empty string. The loader accepts string IDs, and the picker gives that group and the mix the same value. Choosing the group calls onJoin(null), so a voice cannot be moved into it and its current owner may display as the mix. The option values must distinguish the group from no owner.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: the no-owner sentinel overlaps a valid group ID
- confidence: sure

## Opening a shared link during a draft merges it with the draft for undo
- where: apps/playground/src/app/useComposition.ts:43 (useComposition)
- scenario: While a control has a draft visible, a valid hashchange opens a composition using edits.set. That call consumes the pending draft and records the link against the snapshot from before the draft. Undo skips the composition visible immediately before the link opened, even though opening a link is supposed to be its own edit.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: link opening uses the ordinary draft-committing setter
- confidence: sure

## The score preview creates an unnamed mix
- where: apps/playground/src/app/useScore.ts:17 (useScore)
- scenario: Open the playground with ?panel. The score preview compiles a separate mix to obtain clip placement without passing name, contrary to the demo rule in CLAUDE.md. The compiler also explicitly removes this mix from the list, leaving the mix that computes score placement unavailable in the panel.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: anonymous compile with panel listing disabled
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
<!-- done: 12 findings, files read: 8 -->
