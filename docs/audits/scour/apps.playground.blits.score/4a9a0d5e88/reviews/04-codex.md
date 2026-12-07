## Anchor presets pick voices outside the asker's owner
- where: apps/playground/src/blits/groups.ts:39 (waitableOf)
- scenario: A voice inside group A has no siblings, but a top-level voice shares its score. The insert menu uses that voice's bare name for “start after it ends,” which cannot resolve across owners. The menu should offer a voice that the generated anchor can actually resolve.
- evidence: read
- severity: medium
- fix: apps/playground/test/groups.test.ts
- size: line
- cause: missing sibling filter
- confidence: sure

## An empty group ID hides ownership cycles from the tree check
- where: apps/playground/src/blits/groups.ts:53 (treeFault)
- scenario: Import a group with id "" and owner "". The loader accepts string IDs, and the existence check finds the owner, but cycle traversal stops on the empty string and reports a sound tree. The rows traversal then places the group under itself with no root and drops its lane. The import should fail as cyclic.
- evidence: read
- severity: low
- fix:
- size: function
- cause: owner ID tested for truthiness
- confidence: sure

## Changing a span to an owner while moving it out of a span is refused
- where: apps/playground/src/blits/groupEdits.ts:117 (setGroup)
- scenario: Replace a nested span with an owner at the top level in one setGroup call. The result would be valid, but the intermediate kind change still sees the old span parent and returns the original composition. The edit should validate against its destination.
- evidence: read
- severity: low
- fix:
- size: function
- cause: final edit validated in two intermediate states
- confidence: sure

## Level validation accepts duplicate names with outer whitespace
- where: apps/playground/src/blits/edit.ts:114 (levelsOk)
- scenario: Import two levels both named " speed " with valid bounds. The distinct-name check searches for "speed" among untrimmed names, so the import succeeds and the expression scope's Map keeps only the second level. Duplicate names should be rejected.
- evidence: read
- severity: low
- fix:
- size: line
- cause: trimmed lookup compared with raw names
- confidence: sure

## Dragging a score link back onto the same edge keeps its old time offset
- where: apps/playground/src/blits/score.ts:208 (edited)
- scenario: B has `start: { before: 'A', by: 200 }`. Alt-drag B's start onto A's start to make them start together. The edit compares only the name and edge, returns B unchanged, and B still starts 200 ms earlier.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link equality ignores placement kind and offset
- confidence: sure

## Reverse playback can leave a score clip stuck during a move
- where: apps/playground/src/blits/score.ts:229 (startOf)
- scenario: A backward owner starts at 50 ms, seeks to 300 ms, and runs at -1. A 400 ms child starts at local 100 ms, so it is drawn from the owner's start with only 200 ms left. Dragging it from 50 to 100 ms writes local start 50 ms, but the clip still begins at 50 ms. The conversion treats the clipped left edge as an unclipped position on a linear clock.
- evidence: read
- severity: low
- fix:
- size: function
- cause: delta calculated from a clamped clip start
- confidence: sure

## An ambiguous link key can drop one of a join's targets
- where: apps/playground/src/blits/score.ts:142 (joinedLinks)
- scenario: One all anchor waits for custom mark "B.end" on clip ID "A" and the end of clip ID "A.B". Both targets produce the suffix "A.B.end", so one of the two required links disappears.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: line
- cause: ambiguous string key
- confidence: sure

## The Score and Timing choose a voice when a later announcement wins the same name
- where: apps/playground/src/blits/score.ts:108 (clipsOf)
- scenario: Cue a top-level voice named "beat" for 900 ms and another top-level voice with `{ with: 'beat' }`. Before either starts, announce "beat" at 200 ms through the Events panel. The engine's default last resolver can pick the new announcement, but both diagrams keep pointing to the voice scheduled for 900 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts
- size: design
- cause: name matching bypasses the engine's resolver
- confidence: sure

## Timing omits groups from filtered anchor queries
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: A top-level group has tag "lead" and a sibling voice starts with `{ tag: 'lead' }`. The group is cued with its tags and can satisfy the engine query. Timing shows "no voice yet", and the Score receives no joined link to the group.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: query candidates restricted to composition voices
- confidence: sure

## Timing omits announced marks from filtered queries
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: A top-level voice waits on `{ with: { tag: 'beat' } }` and the host announces a mark tagged "beat". The engine starts the voice when that mark arrives, but the timing query has no incoming edge and displays "no voice yet."
- evidence: read
- severity: medium
- fix:
- size: function
- cause: query candidate search omits host announcements
- confidence: sure

## Timing treats a name-only query as a host mark on the wrong score or owner
- where: apps/playground/src/blits/timing.ts:91 (Builder.source)
- scenario: A child in an owner waits on "beat" with no score override, and the host announces "beat" on the child's score. The engine only lets that unqualified child query see siblings. Timing falls back to a host mark anyway. The mark node also lights on a same-named announcement from a different score because liveOf collects only names.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unqualified host fallback and score erased from mark identity
- confidence: sure

## Timing lights an all branch as soon as any query candidate reaches its mark
- where: apps/playground/src/blits/timing.ts:286 (lit)
- scenario: The first voice tagged "lead" ends at 1000 ms and a later-cued voice with the same tag ends at 200 ms. An all anchor waits on the end of the first tagged voice and on a host mark. At 300 ms, the query's outgoing edge into the join lights because the later voice ended, even though the selected first voice is still playing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: live query always reduces candidates with some
- confidence: sure

## Timing lights an in dependency as soon as its destination starts fading in
- where: apps/playground/src/blits/timing.ts:299 (lit)
- scenario: A voice has a 400 ms fade in and is anchored to be fully in at 1000 ms. At 700 ms it is already live, so its incoming in edge is met even though the in mark is still 300 ms away.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice phase substituted for the in timestamp
- confidence: sure

## Timing reports a coast mark after a voice is cut short
- where: apps/playground/src/blits/timing.ts:266 (PAST)
- scenario: A voice with a 1000 ms pass is made to fade out at 200 ms. A leaf inside an all anchor waits on its coast. When the source fades or ends, Timing lights the leaf, although the engine's coastOf returns no mark for a voice cut before its last pass ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fading and done treated as proof of coast
- confidence: sure

## Timing drops numeric placement details for groups
- where: apps/playground/src/blits/timing.ts:166 (timingOf)
- scenario: Set a group's placement to `{ start: 500, end: 1500 }`. Neither the empty-group node nor the populated-group box shows the timing, whereas the same placement on a voice is shown as fixed times.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed placement detail only rendered for voices
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
<!-- done: 15 findings, files read: 6 -->
