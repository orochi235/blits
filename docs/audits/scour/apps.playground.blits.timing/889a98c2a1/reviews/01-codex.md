## The score draws dependencies on voices that failed to cue
- where: apps/playground/src/blits/score.ts:132 (clipsOf), apps/playground/src/blits/score.ts:151 (joinedLinks)
- scenario: An invalid voice tagged "lead" remains in the score with a compile error. A valid voice waiting for a voice tagged "lead" still gets a link to the invalid voice, even though blits cannot select it and Timing filters it out. The same happens for a plain name referencing the invalid voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: score dependency resolution drops the build's fault information
- confidence: sure

## Latest query nodes stay unresolved after blits has already selected a time
- where: apps/playground/src/blits/timingLive.ts:115 (lit, picked)
- scenario: An `all` includes a `latest` query for the end of tagged voices. One tagged voice ended and another is waiting indefinitely for a host mark. Blits' Pick.answer returns the known end and the join can place its asker. Timing keeps the query-to-join edge unmet until every candidate has a time.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: line
- cause: waiting for every candidate in a resolver that picks among known times
- confidence: sure

## Join member edges light at the source mark instead of the offset answer
- where: apps/playground/src/blits/timingLive.ts:144 (lit, met)
- scenario: In `all: [{ with: "lead", by: 500 }, { with: "other" }]`, lead starts at 1000 ms. Its join member lights at 1000 ms although it answers at 1500 ms. A negative offset leaves the member dark past the time it already answered.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: line
- cause: edge highlighting ignores the offset used to time its join
- confidence: sure

## An any join lights while an outstanding member can still answer earlier
- where: apps/playground/src/blits/timingLive.ts:102 (lit, timeAt)
- scenario: Nest an any inside an all. Its first member answers at 1000 ms, and its second waits for a still-unknown start with `by: -500`. At 1100 ms the nested join edge lights. Blits still withholds the any answer because the unknown member could answer before 1000 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: function
- cause: minimum known time used without the unknown members' lead bounds
- confidence: sure

## Join offsets are applied in host time even on a different clock
- where: apps/playground/src/blits/timingLive.ts:98 (lit, timeAt), apps/playground/src/blits/timing.ts:163 (timingOf)
- scenario: At normal transport speed, an asker in a 2x owner waits in a nested all for a sibling's start plus 500 owner ms. Blits answers 250 host ms after that start, while the inner join edge waits 500 host ms. At half speed, a 500 ms negative offset needs 1000 host ms of lookahead, but Timing requests only 500.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts, apps/playground/src/blits/timing.ts
- size: design
- cause: local clock durations treated as host durations
- confidence: sure

## A next query can light for a mark playback has already passed over
- where: apps/playground/src/blits/timingLive.ts:123 (lit, picked)
- scenario: A running voice's out anchor contains an all with a next query for a tagged mark and a second member still waiting on an unannounced host mark. At host time 800 ms, the voice started at 0 and the only matching tagged mark was at 500. Blits compares with its current time and no longer picks 500. Timing compares with 0 and lights the query-to-join edge using 500.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: function
- cause: next query threshold fixed at the asker's start after it begins
- confidence: sure

## Join and query links drop valid IDs containing line breaks
- where: apps/playground/src/blits/score.ts:160 (joinedLinks, walk)
- scenario: Load a composition with a voice whose unique nonempty id is `lead\npart` and have another voice wait for its tag. The timing graph identifies the matching voice, but the score omits the link because the regular expression cannot consume the full ID.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts
- size: line
- cause: line-sensitive regular expression used to parse opaque IDs
- confidence: sure

## The score displays a start time for a voice blits has yet to place
- where: apps/playground/src/blits/score.ts:114 (clipsOf), apps/playground/src/blits/score.ts:118 (clipsOf)
- scenario: Set a clip's start to wait for a host mark that has no announcement. The compiled handle has no start mark, but the score draws the clip at its stored start, commonly 0, with an ordinary playing extent. It should show an unplaced clip until blits fixes its start.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: fixed-start preview used as the fallback for a pending placement
- confidence: sure

## Score links to fade placements terminate at the clip boundary
- where: apps/playground/src/blits/score.ts:129 (clipsOf), apps/playground/src/blits/score.ts:183 (joinedLinks)
- scenario: Give a voice a 250 ms fade-in and set its in anchor to another voice's start. The score draws the dependency to the asker's start, 250 ms before the in mark that the anchor actually aligns. An out anchor similarly draws to end when a fade-out separates the two.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/link.ts
- size: function
- cause: placement slot collapsed to its start or end side
- confidence: sure

## An unresolved placement edge lights when the dependent voice reaches the mark naturally
- where: apps/playground/src/blits/timingLive.ts:146 (lit, met)
- scenario: Give a finite voice an end anchor that names a host mark the composition never announces. The voice reaches its normal end. Timing lights the edge from the unresolved host mark because it checks only whether the dependent voice has ended.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: function
- cause: destination mark occurrence mistaken for successful anchor resolution
- confidence: sure

## Dragging a reverse-group clip clipped at its owner's start can leave it at the same score position
- where: apps/playground/src/blits/score.ts:257 (startOf)
- scenario: A group starts at score 0 and runs backward from seek 1000 at rate -1. Its forward child has a 1000 ms pass and a local start of 500. Without clipping the child's visible entry would be -500, so the score draws it from 0. Dragging the clip to 100 changes its local start to 400, leaving the unclipped entry at -400 and the drawn entry at 0. The edit fails to place the clip where it was dropped and also changes its displayed length.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: applying a translation to the clamped entry as though it were the underlying entry
- confidence: sure

## Files read
apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 11 findings, files read: 6 -->
