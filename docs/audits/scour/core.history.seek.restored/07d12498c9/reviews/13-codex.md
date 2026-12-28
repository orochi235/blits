## A second rewind leaves object-keyed future records outside history expiry
- where: src/engine/history/seek/restored.ts:196 (Restored.sort)
- scenario: With a looping stateless voice and an object subject, probe the subject, drop it, then seek to between its first probe and drop. Without probing it, seek again to before its first probe. Make a host call such as `announce` to cut the future tape, and play past the original drop plus the history window while keeping the object in the host registry. The second seek moves the record's root before its first meeting, but never classifies it for expiry. A later probe can still reuse its old stagger answer. The equivalent sequence with string keys reclassifies the record for expiry on the second seek.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only value keys are tracked for reclassification on later seeks
- confidence: sure

## Reading or dropping a restored value-keyed subject leaves its old record strongly held
- where: src/engine/history/seek/restored.ts:196 (Restored.sort)
- scenario: Probe many string-keyed subjects on a looping stateful voice, drop them, and rewind to after their original probes but before the drops. Probe the restored subjects and drop them again, then play beyond the history window without another rewind. Each restoration removes its entry from `went`, but `standing` still holds the original records and their snapshot state even after the second drops expire. These records should be collectible while the voice continues playing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: consumed entries are only removed from the standing array on rewind
- confidence: sure

## Two rewinds can preserve a rejection from a future frame
- where: src/engine/history/seek/restored.ts:148 (Restored.back)
- scenario: A stateless voice's target rejects an object on its first probe. Drop the object, rewind to between the rejection and the drop, and then rewind to before that first probe without reading the subject in between. If the host now enables the subject in the target predicate and probes it, the old rejection is returned and the voice contributes nothing. Rewinding directly to the earlier frame would discard the rejection through `Leavings.at` and ask the target on the new probe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lazy restoration of object leavings bypasses the cut's rejection check
- confidence: sure

## Expiring a drop on a paused frame erases state from earlier retained frames
- where: src/engine/history/seek/leavings.ts:52 (Leavings.pausedOut)
- scenario: Run a looping patch with state and probe a subject before mix time 100. At 100 set the rate to zero and drop the subject. Keep syncing until the numbered frame containing the drop has aged out of the paused run. Time 90 stays in the mix-time history window and can still be sought, but its subject record was removed with the drop frame. The first probe after seeking to 90 initializes state afresh instead of restoring the state already recorded before the drop.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/mix/move.ts
- size: design
- cause: expiry checks the departure frame without checking retained frames that need the departing record
- confidence: sure

## Gridded paused playback accumulates departures after their frames expire
- where: src/engine/history/seek/leavings.ts:52 (Leavings.pausedOut)
- scenario: Start a mix with a 100 ms grid and in-memory history, sync at 0 and 125, and pause at mix time 125. On successive held frames, probe and drop new string-keyed subjects of a looping voice. Their departure records are stamped with sampled time 100. The caller looks up paused frames at 100, while the frames that expire are at transport time 125. Neither the time threshold nor the paused cutoff removes those records, so the list and its per-subject index grow for as long as this continues.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/history/leave-expiry.ts
- size: design
- cause: paused expiry uses the sampled timestamp to look up exact transport frames
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 5 findings, files read: 3 -->
