## Changing a reversing owner to a span stops the group and all its children
- where: apps/playground/src/app/GroupPanel.tsx:151 (written)
- scenario: Set an owner's rate to -1 and change its kind to span. The kind selector allows the change and keeps the rate at -1 even though the span control only accepts 0–4. Compilation then omits the group and its children until the rate is fixed. The kind change should leave a valid span rate or make the rate conflict explicit before changing kind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: kind change ignores the span rate constraint
- confidence: sure

## A nested span has no control for its supported end anchor
- where: apps/playground/src/app/GroupPanel.tsx:113 (schemaOf)
- scenario: Give a span an end anchor, then move it under another span. Joining strips only the start and in anchors, and the compiler continues to use the end anchor. The whole anchor row disappears, so the user cannot inspect, change, or clear the end anchor without moving the group out.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: anchor visibility conflates start anchors and end anchors
- confidence: sure

## A group with an empty imported ID cannot be selected as an owner
- where: apps/playground/src/app/OwnerField.tsx:7 (OwnerRow)
- scenario: Open a valid shared composition with a group whose ID is the empty string and select that group in a voice's owner menu. The group and the mix both use the same option value, which the panel maps to leaving the group. A voice already assigned to that group also has the same displayed value as an unowned voice.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/VoicePanel.tsx
- size: function
- cause: no-owner sentinel collides with a valid group ID
- confidence: sure

## Adding a mark can generate a name the editor immediately discards
- where: apps/playground/src/app/MarksFields.tsx:100 (MarksDialog)
- scenario: Start with one mark, rename it to "mark2 " without closing the dialog, then add a mark. The name generator compares raw text and chooses "mark2". Saving trims the existing name and drops the newly added mark as a duplicate. Adding should choose a name free after trimming.
- evidence: read
- severity: low
- fix:
- size: line
- cause: name generation and validation normalize differently
- confidence: sure

## The marks dialog misstates when a mark fires on a looping voice with seek
- where: apps/playground/src/app/MarksFields.tsx:195 (marksNodes)
- scenario: Give a 500 ms voice three passes, seek to 200 ms, and set a mark at 100 ms. The mark is reached in the second pass, 400 ms after the voice starts, while the dialog promises the first pass. It should describe the first pass that reaches the mark from the starting position.
- evidence: read
- severity: low
- fix:
- size: line
- cause: help text omits the initial seek position
- confidence: sure

## The passes control rounds away supported partial passes
- where: apps/playground/src/app/VoicePanel.tsx:182 (written)
- scenario: Enter 1.5 passes for a 400 ms voice. The panel stores two passes, giving 800 ms instead of the supported 600 ms. Entering 0.5 likewise stores one full pass.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: integer rounding and minimum of one on a fractional loop count
- confidence: sure

## Editing passes silently turns off infinite repeat
- where: apps/playground/src/app/VoicePanel.tsx:65 (SCHEMA)
- scenario: Turn repeat on, then edit the still-enabled passes field from 1 to 2. The edit replaces the infinite loop with two passes and turns repeat off, although the repeat switch was left on. The finite-pass control should be unavailable while repeat is on or make its mode change explicit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: two simultaneously editable controls write mutually exclusive loop modes
- confidence: sure

## A nested span offers a ballast setting its parent cannot apply
- where: apps/playground/src/app/HintsFields.tsx:16 (hintsGroup)
- scenario: Nest one span inside another, enable ballast on the inner span, and use a fit that sheds ballast under pressure. The toggle saves true, but the engine explicitly excludes child spans from ballast, so the setting has no effect. The panel should make the option unavailable for nested spans.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: shared hint schema ignores the kind of span child
- confidence: sure

## A role named constructor can hide weight and prevent the voice from playing
- where: apps/playground/src/app/VoicePanel.tsx:166 (configOf)
- scenario: Leave one blend configured, then give an unrelated voice the plain role name constructor. The blend lookup reads the inherited Object constructor as the role's signal, the panel hides weight and shows blend editing, and compilation refuses the bogus signal. This role should stay ordinary until the composition explicitly defines its blend.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: line
- cause: role lookup includes inherited properties
- confidence: sure

## Nested draft routing commits before the outer draft has finished
- where: apps/playground/src/app/edits.ts:48 (createEdits.drafting)
- scenario: In a drafting callback, invoke another drafting callback that sets a value, then set a second value before the outer callback returns. The inner finally switches routing off, so the second write records an undo step immediately. Both writes should remain drafts until the outer edit settles.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nested call clears the outer routing flag
- confidence: sure

## Opening a shared link can absorb a pending control edit into the link's undo step
- where: apps/playground/src/app/useComposition.ts:43 (useComposition)
- scenario: A draft is on screen when a same-page shared hash is opened. The link calls the ordinary set while the draft is held, so undo goes back to before the draft instead of returning to the work on screen immediately before the link opened. The link should open as its own undo step.
- evidence: read
- severity: low
- fix:
- size: line
- cause: link replacement uses the pending draft's undo baseline
- confidence: sure

## Copying a share link drops the debug panel setting
- where: apps/playground/src/app/useComposition.ts:56 (useComposition)
- scenario: Open the playground with ?panel and copy its share link. Opening the link restores the composition but drops ?panel, so the debug panel does not mount. Consuming the hash already preserves the query string.
- evidence: read
- severity: low
- fix:
- size: line
- cause: share URL omits location.search
- confidence: sure

## The score keeps fold entries for groups that are gone
- where: apps/playground/src/app/useScore.ts:16 (useScore)
- scenario: Repeatedly fold a group, delete it, and add another group. New groups get increasing IDs, and deleted IDs stay in the set for the life of the playground. The set can grow beyond the maximum number of groups in a composition, and an imported composition that reuses a deleted ID inherits the old fold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fold state is never reconciled with group lifetime
- confidence: sure

## The playground score compiles an unnamed mix
- where: apps/playground/src/app/useScore.ts:17 (useScore)
- scenario: Open the playground with ?panel and edit the composition. The score compiles a mix without a name, then expressly unlists it before using it to place score clips. The repository requires every demo mix to be named for panel identification.
- evidence: read
- severity: low
- fix:
- size: line
- cause: score compile omits the mix name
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

<!-- done: 14 findings, files read: 8 -->
