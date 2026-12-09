## Seeking to the exact frame of a drop leaves the mix dropped
- where: src/engine/time/transport/transport.ts:203 (Transport.undrop)
- scenario: On a transport with history and a tape, sync at 100, save its frame number, drop a member and sync at 200. Seek to the saved frame. The public drop contract says the member is restored even at the drop frame, but the strict sequence comparison leaves it dropped, so it receives no further syncs and its marks remain absent.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: membership restore and tape positioning treat the drop as part of the frame to restore
- confidence: sure

## Dropping the sole sleeping member does not wake a now-running bare clock
- where: src/engine/time/transport/transport.ts:179 (Transport.drop)
- scenario: Sync a rate-1 transport whose only mix is empty, then let a ticker sleep on its true inert result. Drop the mix. The empty transport now reports false from inert because its clock is running, but drop sends no wake notification, so the ticker stays asleep and the bare clock stops receiving timestamps.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: drop does not notify the frame driver of the inert transition
- confidence: sure

## A booker that drops its own mix leaves the remaining bookers running
- where: src/engine/time/transport/transport.ts:342 (Transport.book)
- scenario: Register two bookers on a mix. Have the first booker's take drop that mix, as in the existing single-booker drop test. The second booker's clock callback still runs during that sync, and its scan can book future hits on the dropped mix. Dropping it should stop both bookers immediately.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the dropped flag is checked once before iterating all bookers
- confidence: sure

## A wake listener that drops its own mix can suppress another mix's wake
- where: src/engine/time/transport/transport.ts:294 (Transport.unhush)
- scenario: On a shared transport let mixes A and B go inert, register a wake listener on each, then change both in one Mix.call. If A's wake listener drops A, the removal shifts B into A's position in the live array. The iterator skips B, leaving its wake pending despite the call being complete.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callbacks can splice the live list being traversed
- confidence: sure

## A bare clock running backward gives the wrong host time for reachable times
- where: src/engine/time/transport/transport.ts:677 (Transport.when)
- scenario: Sync a transport with no mixes or history at 100 and set rate to -1. Its time(120) is 80, but when(80) returns 100. The backward clock reaches 80 at host time 120. The inverse used by when treats a negative steady rate like a stopped clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward-only pace inversion is used for a reverse bare clock
- confidence: sure

## Pruning the tape can strip the first stamp from a branch that survives
- where: src/engine/time/transport/stamps.ts:120 (Stamps.prune)
- scenario: Use the documented weasel history tape. Create two futures after a recorded call P and play one. Let the memory cut prune through P but leave both branches' first calls newer than the cut. The tape keeps the alternate future at its new floor under P's entry ID. Stamps.prune deletes that alternate's first stamp because its predecessor is older than the cut, and only preserves the selected path's first stamp. If the host seeks to the surviving fork point and selects the alternate, replay sees its first call as unsynced instead of waiting for the recorded frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: stamp pruning assumes a surviving floor can lead to only one first call
- confidence: sure

## Bounded tape branch eviction leaves stamp metadata behind
- where: src/engine/time/transport/stamps.ts:104 (Stamps.put)
- scenario: Use a weasel history tape configured with a finite historyLimit and repeatedly seek to the same retained frame and record a replacement future there. The tape evicts old alternatives once the branch cap is reached. The transport continues to keep their stamps. Their predecessor remains reachable, and their timestamps remain above the fixed retention cut, so neither timestamp-based eviction test removes them. Metadata grows with the number of edits even though the tape is bounded.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: stamp lifetime follows time cutoffs instead of tape entry eviction
- confidence: sure

## A reverse drive can put its ticker to sleep before it moves
- where: src/engine/time/transport/transport.ts:240 (Transport.inert)
- scenario: With a tape and a looping voice, sync forward to 100, pause the transport, and sync again. Before polling inert, set rate to -1 and call rebase, then sync at the resumed host timestamp. The drive correctly skips the gap, so mix time stays at 100 for this sync. The sync clears the members' stirred flags, and their rest check still sees the paused underlying pace. The transport reports inert even though the next frame should begin playing the voice backward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the moving drive is ignored by the member-based inert check
- confidence: sure

## A drop can wake the detached mix through a booking cancellation callback
- where: src/engine/time/transport/transport.ts:190 (Transport.drop)
- scenario: Give a steady voice a level signal and book a future announced mark. Have the booking's cancel callback update the level. After syncing, read the transport as inert so the mix subscribes to the level, then drop the mix. Drop marks it detached but invokes the cancel callback before unregistering its input wait, so the level change fires the detached mix's onWake handler.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: teardown calls user code before removing the signal subscription
- confidence: sure

## Repeating a host timestamp after a frame seek skips tape calls already due
- where: src/engine/time/transport/transport.ts:408 (Transport.syncAt)
- scenario: With history and a tape, sync twice at 100, cue a voice in the second frame, then sync at 200. Seek to the first frame at mix time 100 and sync again at the last host timestamp, 200. The cue in the next recorded frame is due at the current normalized host time of 100, but replay is skipped because that time did not advance. A caller holding the host timestamp there can sync indefinitely without seeing the recorded cue.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: tape replay is gated by host-time advancement instead of whether a recorded frame is due
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 10 findings, files read: 3 -->
