## Score links attach to clip boundaries for fade anchors
- where: apps/playground/src/blits/score.ts:135 (clipsOf)
- scenario: Give a clip a 200 ms fade-in and anchor its `in` to another clip's start. The line meets the dependent clip's start, 200 ms before the mark the anchor actually sets. A join uses the same boundary mapping, and an `out` anchor similarly meets the end instead of the start of the fade-out.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/link.ts
- size: design
- cause: dependent mark collapsed into clip edge
- confidence: sure

## Score links can point to a failed cue instead of the cue blits uses
- where: apps/playground/src/blits/score.ts:132 (clipsOf)
- scenario: Give two siblings the same name and make the first fail to compile. Another clip anchoring to that name waits on the surviving cue, but its score link still points to the failed clip. Filtered queries likewise draw links to failed cues because `joinedLinks` calls `timingOf` without the build's cue failures.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link resolution ignores build availability
- confidence: sure

## Latest query stays waiting after the engine has answered from a known mark
- where: apps/playground/src/blits/timingLive.ts:115 (lit)
- scenario: An `all` includes a `latest` query for `end` across two tagged cues, one finite and one looping indefinitely. The engine uses the finite end once it has that answer. The query-to-join edge stays waiting forever because the infinite cue never supplies an end.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts, apps/playground/src/blits/timing.ts
- size: function
- cause: live resolver requires a time from every candidate
- confidence: sure

## Live next queries for an active voice keep picking marks that the engine has moved past
- where: apps/playground/src/blits/timingLive.ts:125 (lit)
- scenario: Start at 0 and use a join in an out anchor with `{ with: { name: "beat", resolver: "next" }, by: 200 }`. Announce beats at 100 and 500. At time 150 the engine's still-playing voice queries from the current clock and picks the 500 beat. Timing's query-to-join edge lights from the 100 beat because it keeps querying from the voice's start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: start is used as the query cutoff after the voice has started
- confidence: sure

## Joined timing offsets use host milliseconds at every playback speed
- where: apps/playground/src/blits/timingLive.ts:98 (lit)
- scenario: At 2× speed, nest an `all` inside another join and give its only leaf a +200 ms offset from a cue's start. The inner join answers 100 host ms after that start in blits. Its outgoing edge stays waiting until 200 host ms because Timing adds the unconverted offset to the host timestamp. An owner's rate introduces the same mismatch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: offsets are applied on the wrong clock
- confidence: sure

## A function inherited from Object can masquerade as a declared timing mark
- where: apps/playground/src/blits/timingBuilder.ts:127 (Builder.source)
- scenario: Query the custom mark "constructor" with `latest` in a join. One matched cue declares it and another has a marks object containing only "peak". The latter is incorrectly treated as declaring "constructor", even though the engine requires an own property, so the Timing pick metadata includes it as a cue with that mark.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited mark names pass the presence check
- confidence: sure

## A join edge ignores the offset on its incoming anchor
- where: apps/playground/src/blits/timingLive.ts:144 (lit)
- scenario: Make a join member `{ with: "beat", by: 200 }` and announce "beat" at 500 ms. The member edge lights at 500 even though its answer falls at 700 and the join still waits. With `{ before: "beat", by: 200 }`, the same edge stays waiting from 300 until 500 even when blits has already used its answer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member status ignores the anchor offset
- confidence: sure

## A queued span's arrows follow score rows when a blend changes cue order
- where: apps/playground/src/blits/timing.ts:140 (timingOf)
- scenario: Put A, B, and C in one queued span in that row order, with A and C in a blend. Cueing emits A and C together before B. The default span ranking follows actual cue order, but Timing draws A → B → C, so the diagram says C waits for B while the span schedules C first.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: row order is substituted for cue order
- confidence: sure

## A queue arrow identifies fade-out as the previous child's pacing mark
- where: apps/playground/src/blits/timing.ts:150 (timingOf)
- scenario: Put a 500 ms clip in an unbudgeted queue, let it hold its final frame, and anchor its out to 1,000 ms. The next child's layout uses the first child's 500 ms pass length. Timing records the dependency as the first child's out mark at 1,000 ms, although that mark does not pace the queue.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pass end is conflated with fade-out start
- confidence: sure

## Dropping a cue onto a blend can make the blend wait on its own member
- where: apps/playground/src/blits/score.ts:264 (applyEdit)
- scenario: Let a blend with two members start after a separate cue named "intro". Drag "intro" onto one of the blend's labels. The role edit admits "intro" and copies the blend's shared anchor to it, so "intro" now waits on its own end and the blend fails compilation. The same dependency is explicitly rejected when made by a link gesture.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: role drag copies shared anchors without checking dependencies
- confidence: sure

## Join links disappear for imported voice IDs containing newlines
- where: apps/playground/src/blits/score.ts:160 (joinedLinks)
- scenario: Import a valid composition with a voice ID containing a line break and use that voice's name in an all anchor. Timing makes a node for the cue, but Score drops the link because the regex used to recover its ID stops at the line break.
- evidence: read
- severity: low
- fix:
- size: line
- cause: node ID parsing assumes a single-line identifier
- confidence: sure

## A large accepted timing graph can overflow the argument stack
- where: apps/playground/src/blits/timing.ts:163 (timingOf)
- scenario: Import one cue with an all anchor containing a few thousand tag queries, each matching dozens of other voices. The loader bounds join depth and voice count but accepts the list width. Timing builds hundreds of thousands of edges, then spreads all their offsets into Math.max and throws on engines with a lower argument limit. Score also calls timingOf when drawing links.
- evidence: read
- severity: low
- fix:
- size: line
- cause: graph edge count becomes a function argument count
- confidence: sure

## Moving a clip clipped at a reversing owner's start can leave its left edge fixed
- where: apps/playground/src/blits/score.ts:258 (startOf)
- scenario: An owner starts at score time 0 with rate −1 and seek 1,000. A child starts at owner time 500, seeks to 800 within a finite clip, and draws from time 0 because its reverse entry would precede the owner. Drag its left edge to 100. The edit subtracts 100 from the child's local start, but the recomputed entry still precedes the owner and the left edge stays at 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag delta assumes the clipped entry moves one-for-one with the cue
- confidence: likely

## Files read

apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 13 findings, files read: 6 -->
