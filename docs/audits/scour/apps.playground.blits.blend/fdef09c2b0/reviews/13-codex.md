## A same-name voice blocks wiring to the last announcement even when a tag excludes the voice
- where: apps/playground/src/blits/wire.ts:89 (queryForMark)
- scenario: Announce `beat` three times, with tags `accent`, `accent`, and `accent`, then cue a voice called `beat` without that tag. Drag the third announcement to a different top-level voice's start. The same-name voice defeats the unfiltered last-match query, and the earlier announcements defeat the first-match tag test, so the drag is refused. A query for `beat` tagged `accent` with the default last resolver picks the dragged announcement.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tags are tried only with the first resolver
- confidence: sure

## Anchor presets insert a wait on a custom mark that the suggested voice does not have
- where: apps/playground/src/blits/anchor.ts:380 (PLACEMENTS)
- scenario: Give the selected voice a sibling named `intro` without custom marks or announcements. The insert menu enables “start at the mark "peak" it places inside itself.” Selecting it anchors the start to `intro`'s nonexistent `peak` and the selected voice fails to start. The menu should require that the suggested source supply the named mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: preset eligibility checks the sibling name without checking its marks
- confidence: sure

## Blend activation offers an endless child as the lead of a together-span blend
- where: apps/playground/src/blits/blend.ts:125 (blendSpanFault)
- scenario: Open a composition JSON with two finite keys voices in a together span, sharing an unblended role, with the first saved as `loop: true` and the second playing once. Load accepts the composition and the inspector offers to blend the role. Activating it copies the endless loop from the invalid first voice to the previously playable second voice, so both are omitted. Activation should be disabled while the shared options make the span's children endless.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: span validation checks patch period without checking the shared loop
- confidence: sure

## Switching a blend to repeat forever drops an existing coast anchor without tripping the edit guard
- where: apps/playground/src/blits/anchor.ts:133 (losesAnchor)
- scenario: Outside a span, cue a finite blend and anchor another voice's start to a member's `coast`, using the provided last-pass preset. Turn on Repeat for a blend member. The edit spreads `loop: true` to the blend and the dependent voice never starts, although the blend edit is supposed to reject loss of its anchor target. The check treats every built-in mark as available even when the edit removes the last pass that supplies `coast`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: built-in mark names are treated as proof of availability
- confidence: sure

## The anchor-loss guard lets an omitted voice hide the loss of a live named mark
- where: apps/playground/src/blits/anchor.ts:132 (losesAnchor)
- scenario: Give a blend member the tag `lead` and the shared mark `peak`. Put a later voice with tag `lead` and invalid function source in the composition, then add a follower with `{ of: { tag: "lead" }, mark: "peak" }` as its start. The compiler omits the invalid voice, so the follower starts at the blend member's mark. Delete `peak` in the blend member's marks editor. The guard considers the omitted voice the last match both before and after the edit and permits the deletion, leaving the follower pending.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts, apps/playground/src/app/App.tsx
- size: design
- cause: anchor availability is checked against authored items without accounting for omitted cues
- confidence: sure

## The anchor preset suggests a blend sibling even when the shared anchor would make that sibling wait on itself
- where: apps/playground/src/blits/anchor.ts:255 (waitableOf)
- scenario: Open the blend preset and edit a member whose first same-owner, same-score sibling is another member of the blend. The anchor menu offers “start with it” and names that sibling. Choosing it does nothing because the anchor would be copied to the sibling itself and the blend edit refuses it. The menu should pick an eligible source outside the blend or disable the preset when it has none.
- evidence: read
- severity: low
- fix:
- size: function
- cause: source selection ignores the blend that shares the resulting anchor
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/blend.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 6 findings, files read: 4 -->
