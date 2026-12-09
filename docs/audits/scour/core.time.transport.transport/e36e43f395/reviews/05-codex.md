## Seeking to the frame of a drop leaves the dropped mix detached
- where: src/engine/time/transport/transport.ts:203 (Transport.undrop)
- scenario: With history and a tape, sync to frame A, drop a mix, sync to frame B, then seek to `{ frame: A }`. The drop is recorded with A's sequence. The seek restores only drops with a strictly greater sequence, so the mix stays detached even though the public contract includes the frame of the drop.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: exclusive sequence cutoff for an inclusive restoration contract
- confidence: sure

## Dropping a mix from its first booking callback can still run its other bookers
- where: src/engine/time/transport/transport.ts:342 (Transport.book)
- scenario: Register two bookers on one mix, both with an upcoming hit. Let the first booker's `take` call `transport.drop(mix)` during sync. The drop resets both bookers through `sought()`, which leaves them enabled, and the transport calls the second booker's `sync()` from its existing snapshot. That booker can take the upcoming hit after the mix was dropped.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: attachment checked before the booker loop
- confidence: sure

## Dropped mixes accumulate while a paused transport discards their frames
- where: src/engine/time/transport/transport.ts:458 (Transport.syncAt)
- scenario: Use finite history without a store, pause the transport at rate 0, and keep syncing while repeatedly creating and dropping transient mixes. Frames.push bounds the paused run in host time, so its older drop frames eventually become unreachable. The drop filter compares only mix timestamps, all equal to the paused time and above reach, retaining every detached mix and its state until the clock advances.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retention checks mix time alone
- confidence: sure

## Dropping the last resting mix leaves the ticker asleep on a running clock
- where: src/engine/time/transport/transport.ts:179 (Transport.drop)
- scenario: Add a transport at its default rate of 1 to a ticker, with one empty mix attached. After the first sync the ticker sleeps because the mix is inert. Drop that mix. The empty transport now answers false to `inert` because its own clock is running, but the drop never calls `woke()`, so the ticker never requests the next frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: dropping the last member skips wake notification
- confidence: sure

## A canceled clock edit can still reanchor a voice at the next wake
- where: src/engine/time/transport/doze.ts:74 (wakeVoice)
- scenario: Start a voice at mix time 0 with the transport paused and sync several host frames at 0. After reading `inert`, change the voice's rate and seek back to an earlier paused frame where the voice had its original clock. Make a host call such as announcing a mark to branch away from that rate edit, then seek ahead to mix time 50. Restoring the old controls leaves the voice's deferred wake fields set, and the original clock still shares the discarded edit's anchor time of 0. The wake reanchors that old clock at 50, so the voice reads its starting position instead of advancing to 50.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: deferred wake survives rewind and is matched only by anchor time
- confidence: likely

## A pending sleeping rate can override a newer rate on a reverse drive
- where: src/engine/time/transport/transport.ts:728 (Transport.setRamp)
- scenario: Use a shared transport with history and a tape. Run it backward to the history floor with recorded calls still ahead so the drive holds at rate 0. Once the members are inert, set rate 1, which queues a sleeping rate. Attach a new mix, then set rate 2 before the next sync. The new mix prevents deferral, so rate 2 steers immediately, but the queued rate 1 survives and `unheld()` applies it after that sync, replacing the newer rate.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: steering bypasses deferred rate invalidation
- confidence: sure

## Tape stamps accumulate while a paused transport discards their frames
- where: src/engine/time/transport/transport.ts:446 (Transport.syncAt)
- scenario: Use finite history, no store, and a tape that keeps entries until pruned. Pause at rate 0 and keep syncing while making recorded edits, such as changing a voice's weight each frame. The retained paused frames roll forward in host time, but mix-time reach stays fixed. The prune gate never opens again, so the tape and the stamp map retain edits before every reachable frame for the duration of the pause.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape pruning gated on advancing mix time
- confidence: sure

## A booking cancellation can seek back before a drop has been recorded

- where: src/engine/time/transport/transport.ts:190 (Transport.drop)
- scenario: A mix on a taped transport has an upcoming booking whose returned `cancel()` seeks to a retained frame strictly before the drop. Call `transport.drop(mix)`. The cancellation runs after the mix leaves `members` but before it enters `dropped`, so that seek cannot find the mix to restore it. When the callback returns, the outer drop logs the new seek destination and sequence instead of the original drop frame, while the mix still has its original drop timestamp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external cancellation runs before drop history is committed
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 8 findings, files read: 3 -->
