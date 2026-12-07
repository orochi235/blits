## A viable any branch cannot rescue a placement from the editor's cycle check
- where: apps/playground/src/blits/anchor.ts:137 (waitsOnSelf)
- scenario: B waits on A's start. Give A an any join between B's start and an independent C's start. The editor rejects A's anchor, although C can place A and then B. The engine rejects an any join for a cycle only if every branch waits on the cue.
- evidence: read
- severity: medium
- size: function
- cause: any branches are flattened into unconditional dependencies
- confidence: sure

## An independent candidate cannot rescue a time-based query from the editor's cycle check
- where: apps/playground/src/blits/anchor.ts:148 (waitsOnSelf)
- scenario: B and C are tagged lead, B waits on A, and C has a fixed start. Give A a start anchor with an earliest query for lead. The editor rejects the anchor because B leads back to A, but the engine can pick C and place both.
- evidence: read
- severity: medium
- size: function
- cause: a single cyclic candidate is treated as decisive for a time-based resolver
- confidence: sure

## An announcement with the asker's own name is rejected as a self-reference
- where: apps/playground/src/blits/anchor.ts:141 (waitsOnSelf)
- scenario: Announce an unscored beat at 500 ms and give the top-level voice named beat a start anchor with beat. The editor rejects the anchor because no other item is named beat. The engine excludes the asker and places it from the announcement.
- evidence: read
- severity: medium
- size: line
- cause: the direct self-reference check ignores announced matches
- confidence: sure

## A query that filters out the asker still triggers the self-reference error
- where: apps/playground/src/blits/anchor.ts:141 (waitsOnSelf)
- scenario: Give a voice named intro with no lead tag an anchor querying name intro and tag lead, before a matching target exists. The editor reports a self-reference although the asker cannot match and the engine accepts the waiting anchor. The same happens for a writes filter the asker does not satisfy.
- evidence: read
- severity: low
- size: line
- cause: the direct self-reference check ignores tag and writes predicates
- confidence: sure

## An owner's natural end hides dependencies on its children
- where: apps/playground/src/blits/anchor.ts:152 (waitsOnSelf)
- scenario: A plain owner has one child and no explicit out. The child gets an anchor after the owner's end via a query naming their shared score. The editor accepts the cycle because it follows the owner's out only to its own start, but the engine detects that the owner's end also waits for the child's end. An anchor on the owner's coast has the same omission.
- evidence: read
- severity: medium
- size: function
- cause: owner out and coast omit child dependencies
- confidence: sure

## A remaining candidate without the requested mark can mask an anchor lost by reparenting
- where: apps/playground/src/blits/anchor.ts:88 (losesAnchor)
- scenario: Three siblings named lead were cued in order with peak on the first and third only. A sibling anchors to lead's peak using the default last resolver. Move the third lead into another owner. The edit is allowed because the first lead still has peak, but the resolver selects the second lead, which cannot answer.
- evidence: read
- severity: medium
- size: function
- cause: availability tests any matching item before applying the resolver
- confidence: sure

## A zero-duration function patch cannot edit hits or marks at valid times
- where: apps/playground/src/blits/composition.ts:209 (inPass)
- scenario: Set a function patch's period to 0 and enter a mark or hit at 100 ms. The editor check compares 100 against a pass length of 0 and reports it out of bounds. The loader accepts a period of 0 and the engine accepts any finite nonnegative timestamp for that pass.
- evidence: read
- severity: medium
- size: line
- cause: zero is treated as a bounded pass
- confidence: sure

## A plain name anchor is drawn from the first matching item even though it resolves to the last
- where: apps/playground/src/blits/timingBuilder.ts:93 (Builder.source)
- scenario: Cue two siblings named lead at distinct times and place another voice with lead. The graph draws the edge from the first matching voice while blits uses the later cue id. The fast path also prefers a voice over a same-name group even if the group was cued later.
- evidence: read
- severity: medium
- size: function
- cause: array order substitutes for the last resolver's cue order
- confidence: sure

## A live announcement cannot take over the source shown in the timing graph
- where: apps/playground/src/blits/timingBuilder.ts:97 (Builder.source)
- scenario: Make an unscored announcement named beat for 5000 ms, place a voice with beat, and use announce now at 1000 ms before the voice starts. The new beat has a higher announcement order, so blits places the voice at 1000 ms. The graph has only the saved announcement node, labeled 5000 ms, and its saved time rank now reads the live announcement. Explicit queries likewise build their candidates from the saved announcements alone.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: graph candidates and ranks are frozen to authored announcements
- confidence: sure

## Inherited object properties are counted as marks for latest queries
- where: apps/playground/src/blits/timingBuilder.ts:127 (Builder.source)
- scenario: Two voices are tagged lead. One has an own mark named constructor and the other has a marks object containing only peak. A latest query for constructor resolves from the first voice in blits. The graph never marks the query answer as known because it counts the other voice's inherited constructor as an expected mark.
- evidence: read
- severity: low
- size: line
- cause: property lookup substitutes for an own-mark check
- confidence: sure

## A queue edge points at the previous fade-out even when the next child starts at pass exhaustion
- where: apps/playground/src/blits/timing.ts:150 (timingOf)
- scenario: Queue two 1000 ms children in a span, with the first child fading out between 300 and 500 ms through an explicit out anchor. The fit lays out the successor from the first child's pass length, at 1000 ms. The graph reports the predecessor's out mark as the source of the turn even though that mark is at 300 ms.
- evidence: read
- severity: medium
- size: function
- cause: the queue diagram substitutes an independently anchored mark for the layout duration
- confidence: sure

## A custom fit can overlap children of an unbudgeted span while the graph shows a strict queue
- where: apps/playground/src/blits/timing.ts:143 (timingOf)
- scenario: Use a queue span with no explicit duration, let the second child overlap, and use a code fit that returns the plan with share set to 0. Blits applies the code fit and starts both at the same time. The graph labels the second child then and draws the strict queue edge because there is no duration.
- evidence: read
- severity: low
- size: line
- cause: overlap labeling assumes fits only change finite budgets
- confidence: sure

## An empty but valid target name cannot be referenced in a placement
- where: apps/playground/src/blits/anchor.ts:205 (queryFault)
- scenario: Clear a voice's name in the editor and choose it as the only sibling the placement preset can use. The preset inserts a query with an empty name, which placement validation refuses. A voice with that name is legal and blits matches an explicit empty name by equality. The JSON form with a name field is rejected too.
- evidence: read
- severity: low
- size: line
- cause: an empty name is treated as a missing name
- confidence: sure

## Wiring an announced mark can silently anchor to a same-name voice
- where: apps/playground/src/blits/anchor.ts:43 (markQueryFor)
- scenario: Make an unscored announcement named beat and a top-level voice also named beat. Drag from the announcement node to a different top-level voice's start. The helper returns the plain name, so the fallback last resolver uses the voice cued after the announcement. The drop succeeds but points to a different source.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/wire.ts
- size: function
- cause: the generated mark query does not account for matching later cue ids
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/writes.ts

<!-- done: 14 findings, files read: 5 -->
