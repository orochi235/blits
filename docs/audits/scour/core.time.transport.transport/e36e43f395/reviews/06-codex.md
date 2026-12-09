## A paused transport retains dropped mixes after their history frames expire
- where: src/engine/time/transport/transport.ts:458 (syncAt)
- scenario: Keep a transport with finite history and no tape or store synced at rate 0 while repeatedly mounting and dropping mixes. Once the paused host-time history window expires, no retained frame can read those former members back. Every drop still has the current mix time, so the at >= reach filter retains every dropped mixer indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drop retention ignores paused frame eviction
- confidence: sure

## A seek to the frame of a drop leaves the dropped mix detached
- where: src/engine/time/transport/transport.ts:203 (undrop)
- scenario: Sync two mixes, drop one, sync again, then seek back by frame to the frame in which the drop happened. The public drop contract includes that frame, but undrop restores only later drops, so the dropped mix remains detached and receives no subsequent syncs.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: drop restoration excludes its own frame
- confidence: sure

## A booker can schedule new work after its mix is dropped during the same sync
- where: src/engine/time/transport/transport.ts:342 (book)
- scenario: Register two bookers on one mix, both with an upcoming mark in their lookahead windows. The first booker's take drops the mix. Drop retracts its bookings, but the second booker in the snapshot still runs and takes the upcoming mark. That new booking survives the drop and receives no further syncs.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: membership checked before the booker loop
- confidence: sure

## A sync at a repeated host timestamp skips recorded calls from that frame
- where: src/engine/time/transport/transport.ts:408 (syncAt)
- scenario: Sync at 100, save the frame number, sync again at 100, and cue a voice in that second frame. Advance, seek back to the saved frame, then sync at the host timestamp of the seek. The next taped cue has the same logical host time as the restored frame. The sync starts a frame but skips replay because host time did not advance, so the cue is absent until a later sync actually advances the host clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape replay gated on host-time advancement
- confidence: sure

## Dropping a mix in its wake listener skips the next mix's wake listener
- where: src/engine/time/transport/transport.ts:294 (unhush)
- scenario: Sync a transport with two mixes, leave them awake, and set the transport's rate. Both mixes are queued for wake delivery. If the first mix's onWake listener drops that same mix, drop splices the live member array while unhush walks it. The second mix is skipped, leaving its callback undelivered and its unwoken flag set.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: callback mutates live iteration array
- confidence: sure

## A bare clock running backward reports its last sync as the time of a future crossing
- where: src/engine/time/transport/transport.ts:678 (when)
- scenario: Use a bare transport as a clock, sync at 100, and set rate to -1. Its retained pace predicts time(120) is 80, but when(80) reports 100, where it reads 100. The bare reverse clock uses the same inversion as a forward-or-stopped pace, which treats a steady negative rate as stopped.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: forward-only inversion used for a bare reverse clock
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 6 findings, files read: 3 -->
