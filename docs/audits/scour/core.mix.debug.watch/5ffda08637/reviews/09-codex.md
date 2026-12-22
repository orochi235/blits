## An early read stays known after first sync when a watcher is attached
- where: src/engine/mix/debug/watch.ts:177 (register, entry.knows)
- scenario: Attach a watcher to a new mix with no voices, pull a subject before the first sync, then sync once without reading it again. The first sync clears the early-read table, but knows still returns true through subjectsOf because the pre-sync pull is one sequence away. The same call order without a watcher returns false, as the knows contract requires in both cases.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: recent watched reads bypass the first-sync cutoff
- confidence: sure

## Watching a mix turns role probes into full-pose probes
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: Use the role probe exercised by test/engine/fold/roles/probe-role.test.ts, calling m.probe(subject, undefined, { role: 'none' }) on a mix with active contributions. It returns the rest pose with no watch, but returns the full mixed pose with a watch because the wrapper drops the third argument. A supplied roleWeights map is also ignored.
- evidence: read
- severity: high
- size: line
- cause: probe wrapper forwards only its first two arguments
- confidence: sure

## Setting the debugger grid lets onWake clock writes bypass the hold
- where: src/engine/mix/debug/hold.ts:264 (hold, handle.setGrid)
- scenario: Sync a playing mix, take a hold, let the mix consume its initial wake, and install a one-shot onWake listener that sets m.rate to 2. Set the debugger grid to a different valid interval. The grid write stirs the mix and setGrid calls unhush, which runs onWake synchronously while quiet is still true. The host rate takes effect immediately instead of waiting for free. With a tape at its tip the rate write is also suppressed from recording.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: grid hush covers host wake callbacks
- confidence: sure

## Held seeks bypass the guard against seeking inside Mix.call
- where: src/engine/mix/debug/hold.ts:245 (hold, handle.seek)
- scenario: Start a mix with a tape and sync it to 100 with 50 still in history. Inside a Mix.call callback, acquire the hold and call hold.seek(50). The outer call has already entered its callback before the hold can defer future calls. The ordinary seek entry rejects this sequence before moving because a host call is being recorded. The hold validates only the target and calls seekUntold directly, allowing the callback to rewind the clock and tape during its own recorded call.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: held seek skips the seek entry's call guard
- confidence: sure

## A mix dropped before first sync keeps accumulating early-read keys after its transport starts
- where: src/engine/mix/debug/early-reads.ts:16 (readEarly)
- scenario: Keep a shared mix for inspection after dropping it before its first sync, as in test/engine/time/transport/drop.test.ts. Continue syncing the transport and pull rows on the dropped mix with successive string subject IDs. Dropped mixes remain readable and this mix's sampled time stays NaN, so pull still calls readEarly for each ID. The first sync clears only current members, and this mix will never sync to stop the keys accumulating. This is the case the lifetime ruling's first-sync reasoning misses.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts, src/engine/time/transport/joined.ts
- size: function
- cause: a detached unsampled mix is still classified as awaiting first sync
- confidence: sure

## Watched reads of a dropped mix get the surviving transport's frame number
- where: src/engine/mix/debug/tap.ts:278 (recordFrame)
- scenario: Watch a mix on a shared transport, sync and drop it, sync the transport again, then probe the dropped mix and sync again for delivery. The record uses the stopped mix's time and timestamp but assigns the newer sequence of the running transport. The drop contract freezes the mix's frame number along with its other clock values.
- evidence: read
- severity: medium
- size: line
- cause: watched frame sequence comes from the former transport
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 6 findings, files read: 4 -->
