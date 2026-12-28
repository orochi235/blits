## A reversal can make a later scheduled fade win over an earlier natural exit
- where: src/engine/mix/move.ts:322 (visitOne)
- scenario: Start a 1000 ms one-shot at mix time 0. At 100 ramp its rate from 1 to -1 over 100 ms and schedule a fade at 400 with a 200 ms duration. Give it a zero-duration natural fade and sync straight to 450. The first leg never reaches the forward edge, and the return leg reaches elapsed 0 at 300. The 450 frame starts the scheduled fade and leaves the voice fading, while a sync at 300 first retires the voice naturally.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled fade precedence is checked before the ramp is turned, while endsAt returns Infinity
- confidence: sure

## A cross-mix anchor chain takes an extra sync when the follower's mix comes first
- where: src/engine/mix/each.ts:19 (moveEach)
- scenario: Attach mix A before mix B to a transport. Cue a one-shot in B on a named score with its start anchored to a yet-unannounced mark. Cue a follower in A on B's start mark. Announce the missing mark for the next frame and sync there. A places against B's old unresolved start, then B starts. The follower misses that frame, whereas reversing the mix attachment order lets the same chain start together.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/place.ts
- size: design
- cause: anchors settle within each mix as it moves, in member order
- confidence: sure

## Retrying a sync at the same timestamp skips a mix whose reduce callback threw
- where: src/engine/mix/each.ts:39 (advances)
- scenario: On a transport with two ungridded mixes, cue a finite one-shot in the second and sync it into play. Have its reduce callback throw once on the sync that would retire it. The first mix has already advanced the shared clock. Retrying at the same host timestamp makes was equal now, and the second mix has no stirred work, anchors, or pins, so it never retries that move and the voice stays live until time advances again.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: movement eligibility uses shared clock progress without checking whether the individual mix completed its move
- confidence: sure

## A child misses a natural exit before its reversal when its owner stops in the same frame
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: Start an owner and its 140 ms one-shot child at time 0. At time 100 ramp the owner from rate 1 to 0 over 400 ms and the child from 1 to -1 over 200 ms. On the owner's clock the child reaches elapsed 140 before turning at owner time 200, then reads elapsed 100 at owner time 300. Sync straight to host time 500, where the owner has stopped at 300. The child stays live inside its passes, while a sync near host time 180 catches its forward exit and retires it.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: the owner's direction at the end of the frame is used to rule out a crossing earlier in that frame
- confidence: sure

## Held syncs leave expired dropped plot indices unavailable
- where: src/engine/mix/move.ts:682 (forgetHeld)
- scenario: With a finite history and tape, plot one subject into a two-number XY buffer, pause the mix at rate 0, and drop that subject. Sync at increasing host timestamps until the paused frame that held the drop is evicted, without touching the mix again. The held sync path skips placement pruning and place only prunes by mix time. Placing a replacement therefore assigns index 1 and put throws for lack of room. Index 0 should be reusable once the drop's frame is gone.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/plot.ts
- size: function
- cause: paused frame eviction does not release placement history unless the mix moves
- confidence: sure

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 5 findings, files read: 5 -->
