## An open arc can start its exit clock before release
- where: src/engine/marks/arcs.ts:149 (cueArc)
- scenario: Cue an arc with an open hold and an exit at mix time 0. Its exit is cued with start Infinity, which the ordinary cue path registers as waiting for the mix to wake. Sync at 200 and then release at 300. Wake has already moved the exit start to 200 and begun it, so release skips it because it is live. A time-varying exit starts partway through its patch at the handoff.
- evidence: read
- severity: high
- fix: src/engine/voice/cue.ts
- size: function
- cause: unknown exit start shares the wake sentinel
- confidence: sure

## Cueing an arc wakes observers before its children are installed
- where: src/engine/marks/arcs.ts:144 (cueArc)
- scenario: On a synced transport register a transport onWake listener that reads marks or probes, then cue an arc with a named enter voice. The owner's inner cue unhushes the transport before the children exist, so the listener cannot see the enter voice. The transport suppresses subsequent wakes until sync.
- evidence: read
- severity: medium
- size: function
- cause: missing transaction around the composite cue
- confidence: sure

## A rejected arc part leaves a partially cued arc behind
- where: src/engine/marks/arcs.ts:162 (cueArc)
- scenario: Cue an arc with a valid enter patch followed by an active patch writing a channel absent from the mix's kit. The call throws after adding the owner and enter, so the enter still affects probes and the caller has no arc handle with which to remove it. An open hold can retain the partial arc indefinitely.
- evidence: read
- severity: medium
- size: function
- cause: child validation after committing the owner and earlier children
- confidence: sure

## An empty part array fades through a silent part
- where: src/engine/marks/arcs.ts:140 (cueArc)
- scenario: Cue an enter and exit with active: [], hold: 300, and blend: 40. The active interval claims the arc's weight despite having no child, so the enter fades to silence and retires. Omitting active extends the enter until the exit crossfade, as an arc with no active voices should.
- evidence: read
- severity: low
- size: line
- cause: empty arrays count as present parts
- confidence: sure

## Arc end marks ignore a fade scheduled during the exit
- where: src/engine/marks/arcs.ts:240 (arcMark)
- scenario: Cue an arc whose exit starts at 200 and ends at 400, then schedule a zero-duration fade at 250. Before sync reaches 250, the end mark still reports 400, although the explicit fade removes the arc at 250. A voice anchored after the arc initially gets the wrong start.
- evidence: read
- severity: medium
- size: function
- cause: explicit fade considered only before the hold boundary
- confidence: sure

## Adding a child leaves its owner's indexed end and coast stale
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: Cue a plain owner with one 100 ms child, then call marks() to populate the index. Cue a second child with a 200 ms duration under that owner and call marks() again. The owner still reports its old 100 ms coast, out, and end because only the added child was dirtied. A direct mark calculation reads both children and returns 200.
- evidence: read
- severity: medium
- size: function
- cause: index invalidation misses dependencies from owners to children
- confidence: sure

## Changing an owner's rate leaves its children's indexed marks stale
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: At mix time 0 cue an owner with a child scheduled to start at owner time 100. Query marks(), set the owner's rate to 2, and query again before syncing. The indexed child start is still at 100, though its owner's new clock puts it at 50. Retiming reorigins child records without touching their mark entries.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: index invalidation misses inherited clocks
- confidence: sure

## An unbounded mark query lists unreachable marks at Infinity
- where: src/engine/marks/marked.ts:240 (walk)
- scenario: Pause the mix clock at 20 with a voice whose end is fixed at mix time 100, then call marks(0, Infinity). The end appears with timestamp Infinity because the clock inverse returns Infinity and the inclusive upper bound accepts it. The same unreachable mark is omitted with a large finite upper bound. The fallback scan also accepts Infinity.
- evidence: read
- severity: low
- fix: src/engine/marks/marks.ts
- size: line
- cause: clock inversion's unreachable sentinel passes the window filter
- confidence: sure

## A fade scheduled after a voice naturally ends overrides its earlier out and end marks
- where: src/engine/marks/marks.ts:178 (markOf)
- scenario: Cue a nonfreezing 100 ms voice with no fade out, then schedule fade({ at: 300 }). Before the next sync its out and end are listed at 300, although the mover lets the voice end naturally at 100. A mark-based anchor or booker can therefore act on the wrong time.
- evidence: read
- severity: medium
- size: function
- cause: scheduled fade takes precedence without comparing the natural end
- confidence: sure

## A child playing backward through its owner can advertise a forward-only inner mark
- where: src/engine/marks/marks.ts:219 (insideOf)
- scenario: Cue a forward-rate child at owner time 0 with an inner mark at 50. At owner time 80 set the owner rate to -1. A fresh mark computation still lists the child's inner mark, since voice.backs only sees the child's own positive rate. Its computed mark time is then clamped to the future time the owner reaches the child's start, even though the child will not approach the mark while playing forward.
- evidence: read
- severity: medium
- size: function
- cause: direction check ignores owner clocks
- confidence: sure

## One cross-mix query can hide departed voices from later queries on their score
- where: src/engine/marks/scored.ts:53 (unhold)
- scenario: On a shared transport without history, let mix A's only voice on score S, named hit, finish. From mix B query a different name on S. The holder scan sees no matching departed voice and removes A from S's holder list even though A still retains hit's departed marks. A later cross-mix anchor to hit on S cannot find it until another voice on S is cued.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: holder eviction uses query-specific matches to judge score membership
- confidence: sure

## Score version entries survive the removal of all voices and departed marks on the score
- where: src/engine/marks/scored.ts:84 (scoreTouched)
- scenario: On a long-lived mix without history, repeatedly create an unnamed owner and cue a short child with a fresh score ID. When the owner retires, the child leaves and its departed scope is dropped. Even if subsequent queries take the mix off each score's holder list, versions retains every score string forever.
- evidence: read
- severity: low
- size: design
- cause: version map has no eviction
- confidence: sure

## An arc can resolve played true during its hold and then be cut short
- where: src/engine/marks/arcs.ts:208 (settleArcs)
- scenario: Cue an arc with a 100 ms active patch, loop: false, hold: 1000, and no exit. At 100 the child freezes and reports played, and the generic owner counter then resolves the arc's played promise true. Fade the arc off at 200. The promise still says it played even though it left 800 ms before its arc end.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: line
- cause: arc shares the plain owner's child-driven played settlement
- confidence: sure

## A voice can advertise full fade-in after it has already been cut off
- where: src/engine/marks/marks.ts:170 (markOf)
- scenario: Cue a long voice with a 100 ms fade-in and schedule an immediate fade-out at timestamp 25. A mark query before the cutoff reports in at 100, even though the voice will leave at 25 without ever reaching full fade-in. A booker can schedule this unreachable event.
- evidence: read
- severity: low
- size: function
- cause: the in mark ignores an earlier fade-out
- confidence: sure

## Resetting the mark index keeps a whole obsolete snapshot alive until the next query
- where: src/engine/marks/marked.ts:72 (MarkIndex.reset)
- scenario: Query marks once with thousands of live voices, then let them all leave without history and stop querying marks. Unread drops trigger reset, which clears the dirty queue and switches to rebuild mode but keeps base and fresh. The mix continues retaining the old voice objects and their patches through those arrays even when no voices remain.
- evidence: read
- severity: medium
- size: line
- cause: rebuild invalidation retains obsolete entry arrays
- confidence: sure

## A durationless arc part collapses to zero instead of playing indefinitely
- where: src/engine/marks/arcs.ts:98 (lengthOf)
- scenario: Cue an arc with a durationless active patch and no explicit hold or part duration. The ordinary voice clock treats that patch as endless, but the arc calculates a zero hold and retires it immediately. The same calculation allows a durationless enter or exit without the documented rejection for a part that never ends.
- evidence: read
- severity: medium
- size: line
- cause: zero patch duration interpreted as zero play span
- confidence: sure

## Files read

src/engine/marks/arcs.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 16 findings, files read: 4 -->
