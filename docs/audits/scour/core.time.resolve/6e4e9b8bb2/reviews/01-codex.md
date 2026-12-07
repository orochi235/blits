## A voice cannot follow a matching announcement with its own name
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Announce 'beat' at 500 on a mix, then cue a voice named 'beat' with anchor.start = { with: 'beat' }. Cue throws that the placement waits on itself even though timeOf would exclude the new voice and resolve the announcement to 500.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: cycle validation omits announced marks
- confidence: sure

## Cycle validation follows a start that has already been fixed
- where: src/engine/time/place.ts:134 (checkPlacement)
- scenario: Start a voice named 'a', cue 'b' with start anchored to 'a', and sync until 'b' has begun. Cue a new 'a' anchored to the start of 'b'. Validation throws because it treats the running 'b' as waiting on the newest 'a', even though place never resolves 'b''s start after it begins.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency graph ignores placement state
- confidence: sure

## An any join rejects a branch that cannot win
- where: src/engine/time/place.ts:107 (checkPlacement)
- scenario: At mix time 0, cue 'a' with a known start at 0, then cue 'b' with start { any: [{ with: 'a' }, { after: 'b' }] }. The known start at 0 already meets resolve's rule for beating the unknown member, but checkPlacement throws before resolving the join.
- evidence: read
- severity: low
- fix: src/engine/time/resolve.ts
- size: function
- cause: any branches are all treated as required dependencies
- confidence: sure

## Another mix's forgotten voice can suppress a local self-wait error
- where: src/engine/time/place.ts:95 (checkPlacement)
- scenario: On a two-mix transport, let a top-level voice named 'a' leave the first mix without history. Cue 'a' on the second mix with anchor.start = { with: 'a' } and no score. The first mix's departed entry suppresses the self-wait error, but timeOf searches only the second mix, so the accepted voice stays pending.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: departed validation ignores local mix scope
- confidence: sure

## A cross-mix anchor chain can settle one sync late
- where: src/engine/time/place.ts:178 (place)
- scenario: On a transport, put a follower in the first mix and its target in the second, with an explicit shared score. Have the second mix's target wait on an announced mark that arrives on the next sync. The first mix places before the second has moved its target and stays pending for that frame. The chain should settle in the sync that receives the mark, regardless of the mixes' order.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: placement rounds are confined to one mix
- confidence: sure

## A fade before the first sync can be scheduled at infinity
- where: src/engine/time/now.ts:7 (nowFor)
- scenario: Before the first sync, cue a voice waiting on an unannounced start and call fade({ over: 100 }). nowFor uses the unresolved start, so the fade begins at Infinity. The voice enters fading, which stops place from resolving its start, and no finite sync can finish the fade.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: unresolved start reused as a control timestamp
- confidence: sure

## An owned voice can advertise a start before its owner exists
- where: src/engine/time/place.ts:15 (startOf)
- scenario: Cue an owner at mix time 100 with seek: 200 and rate: 1, and cue a child at owner time 100. mixTime extrapolates the child's start to mix time 0. ownerReading hides the child until mix time 100, yet marks and a top-level follower selecting the child's start on its score get 0.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: clock inversion extends through the owner's start boundary
- confidence: sure

## A next anchor changes targets before its offset placement can land
- where: src/engine/time/resolve.ts:159 (Pick.consider)
- scenario: Cue matching starts at 100 and 300, then cue a follower at time 0 with start { with: { tag: 'beat', resolver: 'next' }, by: 50 }. Its start initially resolves to 150. Sync at 125 and it moves to 350 because the resolver drops the 100 mark before applying the offset. Regular syncs can keep the follower pending even though the placement at 150 was selected and is still ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the resolver drops a selected mark before its placement is due
- confidence: sure

## A join can reuse a target from a discarded history branch
- where: src/engine/time/resolve.ts:106 (member)
- scenario: Cue a voice with an all join waiting for 'a' and 'b'. Later cue 'a' at 500, so member caches 500 while 'b' is still missing. Seek to a frame after the follower's cue but before 'a' was cued, then branch by announcing 'b' at 300. The restored follower reuses 500 from the parked 'a' and starts even though its new branch has no 'a'.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/voice.ts
- size: design
- cause: join answers persist across a history cut
- confidence: sure

## A waiting cross-mix anchor retains every dropped target mix
- where: src/engine/time/resolve.ts:310 (foldOf)
- scenario: Keep a voice pending on an end mark from a named score. Repeatedly add a mix to the same transport, cue a matching looping voice with an unknown end, sync once, then drop that mix. Each lookup stores a strong reference to the mix and its fold on the still-pending asker. Dropping the mix removes it from transport membership but leaves the fold reachable, so memory grows with each dropped mix.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: per-anchor cache uses strong mix keys
- confidence: sure

## Time-based resolvers lose eligible marks after voices are forgotten
- where: src/engine/time/resolve.ts:233 (timeOf)
- scenario: Without history, cue three identically named one-shot voices in order of start times 100, 0, 200 with durations that make them leave in cue order at 300, 400, 500. After they are forgotten, a new earliest query for their start resolves to 100, though the middle voice started at 0. The departed fallback keeps the first and last departures for each matching label, which cannot preserve time-based extrema.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: design
- cause: departure-order representatives are reused for mark-time queries
- confidence: sure

## An all join can miss a known member behind an unresolved one
- where: src/engine/time/resolve.ts:38 (resolve)
- scenario: Cue a voice with start { all: [{ with: 'later' }, { with: 'beat' }] }. Announce 'beat' at 100 and sync past 100 before announcing 'later' at 300. Each early evaluation returns at 'later', so it never caches 'beat' before the transport expires that announcement. The join waits indefinitely. Reversing the two members lets it cache 'beat' and start at 300.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: all short-circuits before recording subsequent answers
- confidence: sure

## Pausing the mix leaves stale start marks for host-timed anchors
- where: src/engine/time/place.ts:195 (place)
- scenario: At rate 1 place a voice with anchor.start = 1000, then pause the mix at 100 and sync at host time 200. Pace.at returns Infinity for the future host timestamp while paused, but place leaves the old mix start at 1000. A new follower on that start therefore still resolves against the old prediction, while an equivalent voice cued with start: 1000 is repinned to Infinity and exposes no start mark.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: placement discards the unreachable result of host-time conversion
- confidence: sure

## A child can wait forever on its own owner's end
- where: src/engine/time/place.ts:134 (checkPlacement)
- scenario: Cue a plain owner named 'group' on score 's', then cue its only child with start { after: { score: 's', name: 'group' } }. The validator follows the owner's explicit placement only and accepts the child. The owner's end needs the child's end, and the child cannot start until the owner's end is known.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: dependency graph omits marks derived from child timing
- confidence: sure

## A tagged query can be rejected as a self-wait when the asker lacks the tag
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Cue a voice named 'step' with no tags and start { with: { name: 'step', tag: 'trigger' } }, intending to cue the tagged trigger later. Validation throws a self-wait even though the asker could never satisfy the query. A query for a distinct name can wait for a later cue as expected.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: self-match ignores tag and writes filters
- confidence: sure

## One query can hide a mix's departed marks from other queries
- where: src/engine/time/resolve.ts:245 (timeOf)
- scenario: Let 'intro' on score 'show' leave a target mix without history. A cross-mix query for 'missing' on 'show' sees no matching departed voice and unholds the target mix from the score. A subsequent query for 'intro' on 'show' cannot see its departed mark, even though the same query would have found it before 'missing' was queried.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: holder eviction uses query matches to decide score membership
- confidence: sure

## A time-based query treats an unresolved candidate as a required dependency during validation
- where: src/engine/time/place.ts:127 (checkPlacement)
- scenario: Cue 'seed' with tag 'beat' and start 100, then cue 'b' with start { with: { tag: 'beat', resolver: 'earliest' } }. Cue 'a' with tag 'beat' and start { with: 'b' }. Validation throws because it assumes 'b' needs 'a', but runtime resolution can pick 'seed' at 100 while 'a' is unresolved, then place 'a' at 100 too.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: cycle validation treats every candidate as a dependency
- confidence: sure

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 17 findings, files read: 4 -->
