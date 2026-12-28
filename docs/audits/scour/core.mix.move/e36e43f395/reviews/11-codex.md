## Replacing a plot leaves earlier placements able to reappear on replay
- where: src/engine/mix/plot.ts:37 (plot)
- scenario: With a history tape, sync, place subject A in a later frame, then replace the entire list with plot([B], xy). Seek back before A's placement and play forward to after the replacement. The replacement clears the placement journal but leaves A's recorded place call. Replay can allocate a new index for A beside B, and there is no recorded replacement to remove A again. At the final time, only B should have an index, as it did during the original run.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts, src/engine/history/tape/tape.ts
- size: design
- cause: untaped list replacement clears the placement journal
- confidence: sure

## A child can miss its natural exit when its owner pauses after the crossing
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: At mix time 0, start an owner and its 15 ms child, both at rate 1. Ramp the owner to 0 over 180 ms and the child to -1 over 100 owner ms. The child reaches 15 on its incoming leg and turns at owner time 50. On a single sync to mix time 200, the owner's clock is stopped at 90 and the child reads 9. The heading guard discards the earlier crossing, and the ordinary end check keeps the child alive. With a sync during the first leg, the child finishes and retires.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exit search tests the owner's current direction
- confidence: sure

## Turning an owner's clock can erase a child's completed pass
- where: src/engine/mix/move.ts:305 (visitOne)
- scenario: With no history, start a plain owner and its 30 ms child at mix time 0, with zero fade out. Ramp only the owner from 1 to -1 over 200 ms. Its clock crosses 30 going forward, peaks at 50, and reads 18 at a sync to 180. The child has no ramp of its own, so the earlier exit check is skipped. The end check sees a backward child at 18 and leaves it playing. A sync at 50 finds the child past its end and retires it, as the coarse sync should.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: design
- cause: earlier crossings are checked only for the child's own ramp
- confidence: sure

## An idle last mix keeps expired announcements eligible for anchors
- where: src/engine/mix/move.ts:94 (moveTo)
- scenario: Give a transport 100 ms of in-memory history, put an ungridded mix first and a mix with a 1000 ms grid last, and announce a mark on a named score at time 0. Keep syncing through 300 ms. The last mix stays on sample 0, so it never runs the only announcement cleanup for a transport with history and members. A fresh anchor on the first mix can still resolve the mark after it is out of history. It would stop resolving if the last mix were ungridded or the members were in the opposite order.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/time/transport/transport.ts
- size: function
- cause: shared announcement expiry depends on the last member moving
- confidence: sure

## The first sync can start a cross-mix anchor from an unconverted host timestamp
- where: src/engine/mix/each.ts:18 (moveEach)
- scenario: On a transport with two mixes, cue a voice on the second mix at host time 100 and cue a voice on the first mix anchored 60 ms before that voice's start on their shared score. Set the transport rate to 2 before its first sync, then sync at host time 50. The new clock puts the target at mix time 150, so its dependent should wait until mix time 90. The prepass skips both mixes because their shared clock is still NaN. The first mix reads the second voice's old start of 100 and starts its dependent at 40. By the time the second mix repins its start, the dependent has already started and will not be placed again.
- evidence: read
- severity: medium
- size: function
- cause: pin prepass skips the first frame
- confidence: sure

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 5 findings, files read: 5 -->

