## A newly placed subject can stay outside a finder until the next sync
- where: src/engine/mix/plot.ts:73 (place)
- scenario: Probe a mix with a live within finder to cache its answers. Then register a new subject with place, add its returned index to the finder’s host-side membership, and probe that subject before syncing. The finder still returns the previous cached membership because place leaves the frame unchanged. The newly registered subject should be visible to the finder, just as a probe after plot, put, or moved uses fresh answers.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: line
- cause: placement leaves the finder frame unchanged
- confidence: sure

## A gridded last mix prevents the transport from expiring announcements
- where: src/engine/mix/move.ts:94 (moveTo)
- scenario: Use a transport with 100 ms of in-memory history, an ungridded mix, and a last mix with a 1000 ms grid. Announce a mark at time 0 and sync at 200 and 300. The first mix moves but cannot expire announcements, and the last mix is skipped because it still samples at 0. A marks query still returns the announcement after the transport’s history window has passed it. Expiry should follow the transport clock even on frames that hold the last mix’s sample.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/mix/move.ts
- size: function
- cause: transport-wide expiry depends on visiting the last member
- confidence: sure

## A freezing voice can miss its played settlement when a ramp turns between frames
- where: src/engine/mix/move.ts:305 (visitOne)
- scenario: Cue a 100 ms voice with freeze set to 'after'. At mix time 50, ramp its rate from 1 to -1 over 240 ms. The clock reaches 110 at the turn and returns to 50 by mix time 290. With an intermediate sync at 150, the voice reaches its end and played resolves true. With a single sync from 50 to 290, exitBeforeTurn filters out the frozen edge and visitOne sees only the returning clock, so played is still pending even though the last pass ended.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/turn-exit.ts
- size: function
- cause: detection of a completed pass is coupled to fading at the edge
- confidence: sure

## A child’s exit before a ramp reversal is lost when its owner reaches a remap plateau
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: Use an owner remap that reads one-to-one up to 100 ms and then holds at 100 ms, like the plateau in test/engine/time/owner.test.ts. Start a 20 ms child at owner time 0 and ramp the child from rate 1 to -1 over 120 ms. The child reaches 30 ms at its turn and has returned to about 17 ms when the owner holds. Sync straight to mix time 150 and the owner’s current heading is zero, so the earlier exit is ignored. With an intermediate sync at 30, where the child has already reached its end, the child retires. Both sync sequences should retire it at that earlier crossing.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: function
- cause: eligibility uses the owner’s heading at the observation frame instead of the crossing
- confidence: sure

## A span refit interrupted by a throw is lost after the child is retired
- where: src/engine/mix/move.ts:113 (moveTo)
- scenario: On a mix without history, let the first of two children of an unanchored span finish while the second still plays. Have the span’s custom fit throw once when the first child leaves and the plan is recomputed for the second. Retirement has already marked the first child done and removed it from its parent’s children. The recovery only schedules voices that are still alive. Retrying the sync skips the retired child and never retries the failed fit, leaving the surviving child on the old plan.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/fade.ts
- size: function
- cause: retirement commits before the refit and the recovery queues no refit
- confidence: sure

## A cross-mix anchor can start from a stale pinned time on the first sync
- where: src/engine/mix/each.ts:18 (moveEach)
- scenario: Set a shared transport’s rate to 2 before its first sync. Cue a voice in its second mix with an explicit host start of 75 ms and a voice in its first mix anchored to that voice’s start by name and score. First sync at host time 100. The pace now maps the pinned host start to mix time 50, but moveEach skips the shared pin pass while the previous mix time is NaN. The first mix lands its voice using the provisional start of 75, then the second mix repins its voice to 50. The follower starts 25 mix ms late and cannot be placed again once live.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts
- size: line
- cause: the prepass skips pins after the first pace has already been anchored
- confidence: sure

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 6 findings, files read: 5 -->
