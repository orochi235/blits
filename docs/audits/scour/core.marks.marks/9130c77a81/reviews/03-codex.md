## Cueing a replacement arc while asleep can leave a partial arc
- where: src/engine/marks/arc-cue.ts:85 (cueArc)
- scenario: Sync an empty mix, read inert so that it sleeps, then cue an arc without an explicit start whose enter is a fresh spring with named subjects, a replaces tag and a finite duration. Preflight uses the last sampled time and accepts the replacement. The owner cue defers its start until wake, and cue rejects the enter replacement because its owner has yet to start. The failed call should leave no arc behind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preflight omits wake placement
- confidence: sure

## Arc replacement preflight accepts a child starting on a backward parent clock
- where: src/engine/marks/arc-cue.ts:104 (cueArc)
- scenario: Cue a live owner and turn it backward at a positive local time. At that timestamp cue an arc under it with a fresh spring enter, explicit finite part duration, named subjects and replaces. Preflight accepts its child at elapsed zero. The actual child cue checks the composed heading at the start boundary and rejects it after the arc owner was installed. Refusing the replacement should leave the mix unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preflight ignores composed heading at equality
- confidence: sure

## An arc part's departure time depends on sync cadence
- where: src/engine/marks/arcs.ts:163 (settleArcs)
- scenario: Without history, cue a named and scored 100 ms enter followed by a 300 ms active with a 40 ms blend. Sync at 150 and the enter retires at 120, as partEnd predicts. Sync directly to 450 and the arc-end branch retires the enter with its owner at 400. A later anchor querying the departed enter's end should get 120 in both cases.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner retirement preempts earlier part retirement
- confidence: sure

## Pausing an arc in its exit moves its already reached coast and out marks
- where: src/engine/marks/arcs.ts:223 (arcMark)
- scenario: Cue a 100 ms enter, 100 ms hold and 100 ms exit at time 0. Sync to 250 and set the arc handle's rate to 0. Its coast and out marks move from 200 to 250 because the paused clock returns its current anchor for an earlier elapsed value. Both marks should stay at the reached handoff.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reached hold boundary uses the current clock inverse
- confidence: sure

## Arc marks predict no departure when a reversing arc is heading back to its start
- where: src/engine/marks/arcs.ts:242 (arcMark)
- scenario: At time 0 cue a 200 ms active arc, sync to 50, and set the handle's rate to -1. The arc will retire at time 100 when its clock returns to 0. Until it does, its end mark is absent because arcMark asks when its backward clock will read 200. An end anchor can already know the departure at 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end mark only inverts the forward completion boundary
- confidence: sure

## Reduced motion allows unreachable arc part marks before the first sync
- where: src/engine/marks/arcs.ts:192 (partEnd)
- scenario: Create a mix with reduce: true and before syncing cue an arc with a 300 ms enter tween, enter duration 100, blend 40, and an enter custom mark at 115. Marks can list 115 before the first sync because reducedNow still starts false. The first sync removes the mark because reduced motion makes the enter handoff occur at 100. A caller querying the known plan before sync should already get that cutoff.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cutoff reads an uninitialized frame preference
- confidence: sure

## Arc part out marks only appear after an already predictable departure
- where: src/engine/marks/marks.ts:92 (markOf)
- scenario: With history, cue a named 100 ms enter and a 300 ms active with blend 0. The enter's end is listed at 100 but its out is absent because the child freezes after its patch. After the entire arc retires, the same child reports out at its departure. A zero-blend arc handoff already fixes the child's out for an anchor or booker before playback.
- evidence: read
- severity: low
- fix:
- size: line
- cause: part cutoff consulted for end but omitted as an out fallback
- confidence: sure

## A compacted private announcement can block mark queries on another mix
- where: src/engine/marks/listed.ts:13 (listed)
- scenario: Put two mixes on a transport with an archive. Announce a series of same-name unscored beats on the first mix and advance until a middle beat is compacted. Query that timestamp on the second mix. It throws HistoryMiss even though the private announcement cannot appear in its result and all marks visible to that mix are available.
- evidence: read
- severity: low
- fix: src/engine/history/paging.ts
- size: design
- cause: transport-wide gap checked before announcement visibility
- confidence: sure

## A backdated fade can pick the wrong arc part after a rate change
- where: src/engine/marks/arcs.ts:57 (arcFadePart)
- scenario: Cue a 100 ms enter and an open active part. At 200 pause the arc, then call fade with at: 50 and over: 400. The fade starts during the enter on the clock that actually ran at 50, so the enter should supply the fading pose. arcFadePart reads the current paused clock at 50 and gets 200, making the active supply it instead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade classification extrapolates the current clock into the past
- confidence: sure

## An arc part's end moves to its owner's end after retirement under history
- where: src/engine/marks/marks.ts:94 (markOf)
- scenario: Enable history and cue a named 100 ms enter followed by a 300 ms active, with no blend. The enter's end is listed at 100 while the arc is running. Once the arc retires, it retires the retained enter at 400 and marks starts listing its end there. Keeping the part for replay should preserve the handoff time that was visible to marks and anchors during playback.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/engine/voice/fade.ts
- size: function
- cause: final retirement overwrites the logical part departure
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 10 findings, files read: 4 -->
