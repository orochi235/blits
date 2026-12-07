## A held rate change defers a validation error until release
- where: src/engine/mix/debug/hold.ts:99 (hold)
- scenario: Sync a mix without history, hold it, then set its rate to -1 → the assignment returns successfully and releasing the hold throws on a microtask. The unheld assignment throws synchronously so the caller can catch it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete validation before queueing a ramp
- confidence: sure

## A step can land short when it crosses a recorded rate change
- where: src/engine/mix/debug/hold.ts:132 (hold, stepBy)
- scenario: On a taped mix running at rate 1, record a switch to rate 0.5 at mix time 100. Hold and seek back to 50, then step 100 ms → the host target is computed using the rate at 50, but sync replays the switch and lands at 125 instead of 150.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: step converts the target before replaying intervening rate changes
- confidence: likely

## Suppressing a tape entry still writes its replay stamp
- where: src/engine/mix/debug/hold.ts:92 (hold)
- scenario: Sync twice at host time 100 and make the first taped cue after the second sync and a probe. Hold and seek by frame number to the first sync, then cue before probing → the new cue is suppressed by recordEntry but still mints a stamp. Both stamps use host time 100 and the same empty tape predecessor, so the replay metadata for the original cue is overwritten and marks it as before-read. An unrecorded call should leave the original cue's metadata intact.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: suppression runs after stamp mutation
- confidence: sure

## Watching pull reads column getters twice
- where: src/engine/mix/debug/tap.ts:133 (tap, pull wrapper)
- scenario: Pass a columns object whose enumerable getter supplies a fresh Float64Array each time → pull writes the first array, but the frame reports a copy of the second. A getter that permits one access can instead throw after the pull has already written its output. Watching should reuse the arrays pull actually wrote.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: snapshot enumerates the input again after the write
- confidence: sure

## Dropping a mix strands its last watched frame
- where: src/engine/mix/debug/tap.ts:58 (flushEach)
- scenario: Watch a mix on a shared transport, probe it, then drop it before the next transport sync → subsequent syncs skip it in both flushEach and ageEach. The frame is never delivered and its subjects and poses remain retained for as long as the dropped mix and subscription stay alive. The pending frame should be delivered or retired when the mix leaves the transport.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: frame cleanup only visits current members
- confidence: sure

## Watched frames report the hold's synthetic timestamp as the host timestamp
- where: src/engine/mix/debug/tap.ts:250 (readyFrame)
- scenario: Sync at 100, hold at rate 0, then sync from the host at 116, probe, and sync again → the delivered frame's timestamp is 100. The documented host timestamp for that frame is 116.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: frame reads the transport's synthetic clock input
- confidence: sure

## Registry notifications can arrive out of order across copies of blits
- where: src/engine/mix/debug/watch.ts:76 (tell)
- scenario: Load two independent copies that share the registry. In the first listener for an add from copy A, close a mix made by copy B. A later listener receives B's gone event before it receives A's add event, because B starts its own dispatch while A's is in progress. The registry promises to finish delivering the current change before delivering changes raised by its listeners.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the registry is shared globally but the dispatch queue is module-local
- confidence: sure

## A dropped entry's reach moves past its last readable time
- where: src/engine/mix/debug/watch.ts:143 (register, reach getter)
- scenario: Drop a mix from a transport without history at time 100 and sync the transport to 200 → the entry reports reach 200 even though its default read still succeeds at its own stopped time of 100. Without history the entry should report mix.now.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reach uses the live transport time for a stopped member
- confidence: sure

## The registry forgets unwatched probes made before the first sync
- where: src/engine/mix/debug/watch.ts:166 (register, knows)
- scenario: Make a mix without a watch or voices and probe a new subject before the first sync → probe returns a pose and keeps it in lastPoses, but skips linking a chain. The entry's knows still returns false although the host has read that subject.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the lookup ignores subjects kept only in the pose store
- confidence: sure

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts
<!-- done: 9 findings, files read: 3 -->
