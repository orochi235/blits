## Unsubscribing during delivery can leave an obsolete timestamp for the next watcher
- where: src/engine/mix/debug/tap.ts:47 (fit)
- scenario: Watch a mix, sync at 100, and probe. During delivery on sync(116), have the only watcher unsubscribe itself. The unhook deletes hostTimestamp, but the still-running wrapper writes 116 back after delivery. Sync unwatched at 132, subscribe again, and probe before the next sync. The new watcher sees timestamp 116 on the frame sampled at host time 132.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in-flight sync writes to a detached controller
- confidence: sure

## Reads on a mix dropped before its first sync accumulate indefinitely
- where: src/engine/mix/debug/early-reads.ts:16 (readEarly)
- scenario: Create a mix on a transport, drop it before the first sync, then use the stopped mix to probe successive string subject IDs. Its stopped clock stays at NaN even when the original transport syncs. Each probe therefore continues through readEarly and adds the ID to a strong Set. The earlier ruling assumes the mix eventually samples, but the public drop operation can permanently prevent that.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/time/transport/joined.ts
- size: design
- cause: the early-read cache has no terminal state for a detached unsampled mix
- confidence: sure

## A held sync suppresses tape entries for host actions from bookers
- where: src/engine/mix/debug/hold.ts:144 (hold)
- scenario: At the live end of a taped mix, take a hold and run it at rate 1. When a booking comes due during a host sync, have its take callback cue a voice. The cue happens immediately, but record skips it because the held sync is running even though the host made the cue. Seeking back before the cue and replaying the tape cannot reproduce that call.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the tape mute covers host callbacks along with debugger clock work
- confidence: sure

## A dropped mix reports unreachable history after its empty transport seeks backward
- where: src/engine/mix/debug/watch.ts:152 (register)
- scenario: Sync a history-free transport with one mix to 100, drop that mix, then seek the empty transport to 50. The entry now advertises reach 50 by taking the minimum of the transport and mix times. The detached mix stopped at 100 and kept no history, so its reach should remain 100.
- evidence: read
- severity: low
- fix:
- size: line
- cause: detached reach follows a clock that no longer owns the mix
- confidence: sure

## A host's role probe leaves its subject unknown to the debugger
- where: src/engine/mix/debug/watch.ts:179 (register)
- scenario: Cue an arm role with no fixed subjects, sync, and use probe(part, undefined, { role: 'arm' }) as the host's only read of that part, as in the role probe used by the watch tests. A watcher sees the probe and subjects() includes the part, but knows(part) is false because the role probe uses a projection and creates no live chain. The documented knows contract includes subjects read through probe, even without a watcher.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: the documented read coverage omits the role-probe exception
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 5 findings, files read: 4 -->
