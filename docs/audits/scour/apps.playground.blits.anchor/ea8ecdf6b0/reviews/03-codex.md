## Anchor checks use score row order where blends change actual cue order
- where: apps/playground/src/blits/anchorFaults.ts:34 (settle)
- scenario: Put a same-tag standalone voice between two blend members in score order, with the tag on the second member. Let the blend loop indefinitely and the standalone voice end. A follower anchored after the last voice with that tag follows the standalone voice because the compiler cues the entire blend before it. The checker treats the second blend member as last and already unanswered, so removing the standalone voice's tag can strand the follower without triggering the lost-answer check.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: score row order substituted for engine cue order
- confidence: sure

## The anchor checker stops advancing once starts are known, even when an end is still resolving
- where: apps/playground/src/blits/anchorFaults.ts:67 (marksIn)
- scenario: Give a looping voice an end anchored to a beat at 500 ms, and give a second running voice an end anchored after the first. Change the first end to an any of the beat and the end of another indefinitely looping voice. The engine can place the first end at 500 ms once the unresolved alternative can no longer beat it. All starts are already known at time zero, so the checker stops there and can refuse the edit as if the second voice had lost its ending.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: start-only settlement condition
- confidence: likely

## A synthetic host mark can take over an unrelated tag anchor
- where: apps/playground/src/blits/anchorFaults.ts:97 (awaited)
- scenario: A voice starts on the last mark tagged lead, currently an authored beat at 100 ms, ends at 1000 ms, and has a peak 50 ms into its pass that a follower uses. Edit an unrelated voice's end to wait on a future host mark named release with the lead tag. The checker inserts a synthetic release at 1e9 ms. It wins the first voice's tag query, pushing its start past its fixed end and losing its peak. The edit can be refused even though the real build has no release announcement and still places the follower at the peak.
- evidence: read
- severity: medium
- fix: none
- size: design
- cause: synthetic answers share the authored query namespace
- confidence: sure

## Wiring cannot select a mark that is earliest or latest within its tag
- where: apps/playground/src/blits/pickQuery.ts:29 (queriesFor)
- scenario: Author five beat announcements in this order, at 50, 300, 100, 200, and 500 ms, with the three middle announcements tagged accent. Drag the 100 ms beat onto a voice's start. It is neither first nor last in either cue-order set and neither earliest nor latest among all beats. It is uniquely earliest among the accent beats, so a query with both the tag and earliest would work and survive an untagged live announcement. The candidate generator never tries that combination, and the drag is rejected.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: time resolvers generated only for untagged queries
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/anchorFaults.ts
apps/playground/src/blits/pickQuery.ts
apps/playground/src/blits/wire.ts

<!-- done: 4 findings, files read: 4 -->
