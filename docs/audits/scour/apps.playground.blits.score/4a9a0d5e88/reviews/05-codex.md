## Converting a span to an owner while moving it out of a span is refused
- where: apps/playground/src/blits/groupEdits.ts:116 (setGroup)
- scenario: Submit a nested span with kind changed to owner and owner removed in the same edit. The final tree would be legal, but the edit is refused because the intermediate edit tries to make an owner inside its old span.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation against an intermediate parent
- confidence: sure

## Anchor templates can pick a voice outside the current group
- where: apps/playground/src/blits/groups.ts:39 (waitableOf)
- scenario: Edit the anchor of a voice inside an owner when the first voice on the same score is at the top level. The insert menu uses that voice's name, but the generated bare-name anchor only searches siblings and the edited voice waits indefinitely.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing sibling filter
- confidence: sure

## An empty group ID lets ownership cycles pass validation
- where: apps/playground/src/blits/groups.ts:53 (treeFault)
- scenario: Import an owner with id "" and owner "", or a cycle passing through an owner with that ID. Load accepts string IDs including the empty string. The cycle walk treats "" as the end of the chain, and rowsOf then omits the cyclic groups and their descendants because none reach a top-level row.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truthiness check on an ID
- confidence: sure

## The ancestor walk stops before an owner with an empty ID
- where: apps/playground/src/blits/groups.ts:30 (ancestorsOf)
- scenario: Import a top-level group with id "", a child group, and a grandchild group. Move the top-level group into the grandchild. The ancestor walk stops at the child, so the move creates a cycle and removes the subtree from the score.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truthiness check on an ID
- confidence: sure

## Level validation accepts duplicate names after trimming
- where: apps/playground/src/blits/edit.ts:111 (levelsOk)
- scenario: Import two levels named "gain " and " gain". Both trim to "gain", but each trimmed name is checked against the other raw name, so the import passes the distinct-name check while neither level answers an expression requesting the trimmed name.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inconsistent name normalization
- confidence: sure

## Editing a score link can silently preserve a different anchor
- where: apps/playground/src/blits/score.ts:208 (edited)
- scenario: Give a voice a start anchor of { "before": "intro", "by": 200 }, then drag its start link onto intro's start edge. The drag is treated as a no-op even though it requests { "with": "intro" }, so the voice stays 200 ms early. An existing "in" or "out" placement can likewise survive a drag that requests "start" or "end".
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no-op check compares display endpoints
- confidence: sure

## Dragging a clip inside a backward owner uses the wrong starting edge
- where: apps/playground/src/blits/score.ts:227 (startOf)
- scenario: Drag a finite clip within an owner that is running backward. The displayed left edge is where the child enters, but the child's placed start mark is where it leaves. Subtracting that later mark adds an extra clip-length offset to the requested move.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: using an exit mark as the displayed start
- confidence: sure

## Joined score links can lose an alternative path to the same target
- where: apps/playground/src/blits/score.ts:142 (joinedLinks)
- scenario: An anchor uses { "all": [{ "with": "a" }, { "any": [{ "with": "a" }, { "with": "b" }] }] }. The first path to a wins and the second is discarded. Swapping the two siblings of all changes a's displayed link from all to any, even though the anchor means the same thing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: first-path-wins link deduplication
- confidence: sure

## Score and Timing can erase an empty-string query filter
- where: apps/playground/src/blits/score.ts:34 (targetOf)
- scenario: Anchor to { "name": "intro", "tag": "" } when intro has no tags. The parser accepts the string filter and the engine applies it, but the score draws a direct link to intro and Timing also treats the query as a bare name.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/timing.ts
- size: line
- cause: truthiness checks on optional query filters
- confidence: sure

## Timing omits groups from filtered anchor queries
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Give a group the tag "lead" and have a top-level sibling wait on { "after": { "tag": "lead" } }. The engine can resolve the group's end, but the query diagram says "no voice yet" and the score cannot draw its query link.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: candidate search excludes groups
- confidence: sure

## Timing drops announced marks from filtered queries
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Announce a mark tagged "beat" and anchor a top-level voice with { "with": { "tag": "beat" } }. The engine accepts the matching announcement, but Timing omits it from the query inputs and can show "no voice yet" even once the mark has landed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: candidate search excludes announcements
- confidence: sure

## Timing lights an incoming anchor edge before the voice is fully in
- where: apps/playground/src/blits/timing.ts:302 (lit)
- scenario: Use a nonzero fade-in and anchor the voice's in mark to a future time. Between fade start and the in mark, state is already live and the edge is drawn as met even though the mark it sets is still ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inferring the in mark from the live phase
- confidence: sure

## Timing treats every filtered query like an any join when lighting links
- where: apps/playground/src/blits/timing.ts:286 (lit)
- scenario: An all join includes a query for the end of the last-cued voice tagged "lead". The first tagged voice ends while the last tagged voice is still playing. The edge from the query to the join lights early because any matching voice suffices to light it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: resolver ignored by live query evaluation
- confidence: sure

## Timing shows a hard queue dependency for children fitted to overlap
- where: apps/playground/src/blits/timing.ts:205 (timingOf)
- scenario: In a short queue span, permit overlap on the second child and fit with a condense step that moves it earlier. The second child can start before the first finishes, but Timing labels the edge "then" and identifies the first child's end as the mark it waits on.
- evidence: read
- severity: low
- fix:
- size: function
- cause: span edges derived from nominal order alone
- confidence: sure

## Turning a backward owner into a span leaves it unable to compile
- where: apps/playground/src/blits/groupEdits.ts:113 (setGroup)
- scenario: Set an owner to rate -1, then select span in the kind menu. The menu allows the switch when the owner holds only voices, but the edit retains the negative rate and the compiler rejects the span and leaves out its descendants.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx
- size: function
- cause: kind switch preserves an incompatible rate
- confidence: sure

## Timing merges same-named announcements from different scores
- where: apps/playground/src/blits/timing.ts:74 (Builder.mark)
- scenario: Put a "beat" announcement at 100 ms in score A and another at 1000 ms in score B, with a voice in each score waiting for its own beat. Timing shows one node and one timestamp for both waits, and lights the mark inputs as soon as either beat occurs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: announcement identity omits the score
- confidence: sure

## Timing counts an interrupted voice as having finished its passes
- where: apps/playground/src/blits/timing.ts:267 (PAST)
- scenario: Let a long voice fade early via an out anchor while another voice has a join input waiting on its coast mark. Timing lights the input during fade or after departure, but the engine never produces coast for a voice cut short.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: elapsed marks inferred from terminal phases
- confidence: sure

## Files read
apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts

<!-- done: 17 findings, files read: 6 -->
