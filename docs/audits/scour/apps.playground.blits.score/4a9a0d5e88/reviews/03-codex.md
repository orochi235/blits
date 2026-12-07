## Anchor presets pick voices outside the asker's owner
- where: apps/playground/src/blits/groups.ts:39 (waitableOf)
- scenario: Put lead inside a group as the first voice and outro at the top on the same score. The outro inspector offers “start after it ends” using lead, but the plain name lookup searches only outro's top-level siblings and cannot resolve lead.
- evidence: read
- severity: medium
- fix: apps/playground/test/groups.test.ts
- size: line
- cause: missing sibling filter
- confidence: sure

## Empty group IDs can hide an ownership cycle
- where: apps/playground/src/blits/groups.ts:46 (treeFault)
- scenario: Import owners with IDs "" and "a" pointing at each other. The loader allows string IDs including "", and the cycle walk stops at the empty owner link. The import passes the tree check and rowsOf cannot reach either group from the top. The editor's ancestor walk also stops at that link when checking a proposed reparent.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truthiness check on group IDs
- confidence: sure

## A padded level name can duplicate another level's name
- where: apps/playground/src/blits/edit.ts:111 (levelsOk)
- scenario: Import two levels both named " gain " with different values. Both pass validation because each candidate is trimmed and compared with the other level's raw name. The expression scope indexes both by the same raw name, so the last value wins.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inconsistent normalization in uniqueness checks
- confidence: sure

## A valid group kind change and reparent can be refused
- where: apps/playground/src/blits/groupEdits.ts:109 (setGroup)
- scenario: Update a child span to an owner and move it to the top in the same setGroup call. The final tree is valid, but setGroup tries the kind change under the old span first and rejects the whole edit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation of an intermediate state
- confidence: sure

## Dragging a clip with a backward owner uses the opposite edge as its origin
- where: apps/playground/src/blits/score.ts:225 (startOf)
- scenario: A group starts at 50 ms with rate −1 and seek 700. Its 400 ms child starts at local 100 and is drawn from score 250 to 650. Dropping the child's body at 300 should move its local start to 50. The edit uses the child's start mark at 650 instead of its drawn left edge at 250, sets local start to 450, and moves the clip the wrong way.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: raw start mark used in place of rendered clip position
- confidence: sure

## Relinking to the same edge can preserve an old offset or a different mark
- where: apps/playground/src/blits/score.ts:207 (edited)
- scenario: A voice starts with `{ before: "intro", by: 200 }`. Drag its start connector onto intro's start to set a zero-offset `with` anchor. The no-op check treats both anchors as the same because both point at the same drawn edge. It likewise conflates intro's `in` with its `start`, and `coast` or `out` with its `end`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: edit equality based on display endpoints
- confidence: sure

## Distinct joined links can collide when imported IDs contain punctuation
- where: apps/playground/src/blits/score.ts:142 (joinedLinks)
- scenario: Give voice "a" an end join waiting on the end of "b.start-c", and give voice "a.end-b" a start join waiting on the end of "c". Both links have key "a.end-b.start-c.end", so the second disappears from the score.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: line
- cause: delimiter-based tuple key
- confidence: sure

## Linking two blend members can make the blend wait on itself
- where: apps/playground/src/blits/score.ts:199 (edited)
- scenario: Drag one blended voice's start connector onto another member's end. The sibling check accepts it and applyEdit copies the resulting placement to every member, including the named target. The common placement now asks for an end from the blend it is supposed to start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link validated before propagation to the blend
- confidence: likely

## Empty query filters are ignored by the diagram's plain-name shortcut
- where: apps/playground/src/blits/timing.ts:87 (Builder.source)
- scenario: An anchor selects `{ name: "lead", tag: "" }` when lead has no tags. The engine treats the empty string as a tag filter and finds no match. Timing and Score both draw a dependency on lead as if there were no tag filter.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts
- size: line
- cause: truthiness test for optional filter fields
- confidence: sure

## Timing queries can omit the group or announced mark that resolves them
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Set a voice's start to `{ with: { tag: "beat" } }` and announce a mark tagged "beat". It starts at the announcement, while Timing reports "no voice yet" with no source. A query using a name plus an explicit resolver can likewise select a matching group in the engine while Timing omits it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: candidates restricted to composition voices
- confidence: sure

## A mark on the wrong score appears to satisfy a Timing dependency
- where: apps/playground/src/blits/timing.ts:74 (Builder.mark)
- scenario: Two scores announce "beat" at different times. A voice on the later score waits on its own "beat". The diagram uses the first same-name announcement for its detail and lights the mark edge when the first score's event is heard.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: announcement identity loses score
- confidence: sure

## Timing lights fully-in dependencies at the start of a fade
- where: apps/playground/src/blits/timing.ts:276 (lit)
- scenario: Set a voice to start at 0 and fade in over 400 ms. At 100 ms a join input waiting on that voice's `in` shows as met because the handle is already live. An edge that sets a destination's `in` also lights as soon as the destination starts, even when its `in` mark is still ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark timestamps replaced with handle phase
- confidence: sure

## A Timing query in a join lights when an unselected candidate reaches the mark
- where: apps/playground/src/blits/timing.ts:286 (lit)
- scenario: Start a join with a query waiting for the end of the last cued voice tagged "lead". Cue two matching voices and let the earlier one end first. The query's edge into the join lights as soon as either candidate ends even though the resolver picks the second one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: all query resolvers treated as existential checks
- confidence: sure

## Timing drops fixed placement times for groups
- where: apps/playground/src/blits/timing.ts:164 (timingOf)
- scenario: Give a group `{ start: 1000, end: 3000 }` as its placement. Timing displays neither fixed time, regardless of whether the group has members. A voice with the same placement displays both so the group loses timing information shown for equivalent voice placements.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed-time labels built only for voice nodes
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts

<!-- done: 14 findings, files read: 6 -->

