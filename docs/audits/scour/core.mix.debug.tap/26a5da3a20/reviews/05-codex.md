## Dropping an unwatched mix throws during detachment
- where: src/engine/mix/debug/tap.ts:270 (retireTap)
- scenario: Drop a mix that has no watchers. The transport removes and detaches the mix, then calls retireTap. The missing tap makes the optional-chain expression undefined, which passes the early return and throws on tap.seen. The drop should complete, including the cleanup after retireTap.
- evidence: read
- severity: high
- size: line
- cause: missing tap excluded from null check
- confidence: sure

## A release callback can still get paused frame deadlines from a freed hold
- where: src/engine/mix/debug/hold.ts:248 (free)
- scenario: Pause a playing gridded mix with a hold, and queue a Mix.call whose callback asks the transport for its next frame at the last host sync timestamp. On free, the callback runs with heldStill cleared and sync already routed to the real clock. The deadline query still uses the hold at rate 0 and returns Infinity, even though the live clock will reach the next grid boundary. A host scheduling from that callback should receive the live deadline.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: deadline queries use the retained hold without checking active
- confidence: sure

## Files read
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts

<!-- done: 2 findings, files read: 2 -->
