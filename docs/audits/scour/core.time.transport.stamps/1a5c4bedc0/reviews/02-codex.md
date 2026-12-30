## Forking before a fade wakes overwrites the wake on the original tape branch
- where: src/engine/time/transport/doze.ts:45 (cutWakes)
- scenario: Start a nonzero fade while a taped mix is asleep, sync to wake it, then seek to the frame after the fade was requested and before it woke. Make a host call that forks the tape, and sync the new branch on a different schedule. Switch back to the original future and replay it. Cutting writes to the saved ramp and the tape's shared wake object, so replay can use the replacement wake rather than the original branch's wake.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: branch-local wake changes mutate shared history
- confidence: sure

## Replaying a sleeping motion can wake it in an earlier frame with the same sampled time
- where: src/engine/time/transport/doze.ts:259 (wakeMotions)
- scenario: With a gridded taped mix running at a steady rate of 0.5, call a tween's untimed set while asleep, then wake it on a later sync in the same grid cell. Seek back before the request and then forward to an exact mix time between the request and the wake sync. The seek's move still samples the same grid cell. It applies the set because the saved wake time equals the sample, although the wake frame has not been reached.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: wake comparison omits frame identity
- confidence: likely

## A capped ticker can skip the first frame after its clock goes backward
- where: src/engine/time/transport/ticker.ts:184 (frame)
- scenario: Use the documented custom RAF with fps 60 and a busy mix. Deliver timestamps 0, 20, and 19. The second sync leaves the pacing grid at about 16.67. The third timestamp goes backward from the last sync, but it advances relative to the grid, so the cap skips it and the mix misses the clock reversal.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: cap tests reversal against the pacing grid
- confidence: sure

## Switching back to a retained branch cannot restore a mix that joined outside a recorded call
- where: src/engine/time/transport/joined.ts:144 (dropReplaced)
- scenario: Sync a taped transport, create a mix directly on it, cue it, and sync again. Seek before the join and make a host call to start another branch. Then select the retained original branch with Tape.switchBranch and play it forward. The original branch still contains the cue, but the mixer was detached, removed from membership, and given no restoration record, so it does not play on that branch.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: branch replacement permanently detaches direct joins
- confidence: sure

## Stamp metadata grows past the retention limit of a tape without eviction notices
- where: src/engine/time/transport/stamps.ts:131 (put)
- scenario: Supply a bounded TapeMaker that keeps the current branch and a fixed number of alternate branches and omits the optional eviction notification. Keep a root call, then repeatedly seek to that root and make a fresh cue while the transport is paused. Old alternate branches are evicted while the oldest current-path timestamp stays fixed. Their stamps accumulate in the map after the tape has discarded the operations they describe.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: eviction fallback tracks only advancement at the current path's front
- confidence: sure

## A frame seek can show a mix before it joined when two frames share a host timestamp
- where: src/engine/time/transport/joined.ts:113 (joinedHere)
- scenario: On a taped transport, sync at 0 and 100, save the frame number, then sync at 100 again as in test/taperate.test.ts. Join a mix directly after the second sync, with no tape calls between the frames. Seek to the saved frame. The join's host time and tape predecessor both match, so Transport.has returns true for a mix that joined in the later frame.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: join position omits frame identity
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 4 -->
