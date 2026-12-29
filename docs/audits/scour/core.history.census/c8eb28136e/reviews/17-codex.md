## Baseline prefix reuse breaks cycles back to a growing output array
- where: src/engine/history/host-equal.ts:28 (pairOutputPrefix)
- scenario: A checkDriver scene returns a growing event array whose first event has a `log` field pointing to the array itself. Follow that event with an ordinary appended event. Prefix pairing treats references to the old and new roots as equal, then deletes the root pair and allows baseline storage to reuse the first event's saved node. That node points to the previous frame's array, so the rebuilt baseline splits the cycle and the checker flags an identical second run.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: prefix pairing permits references to a root whose saved identity changes
- confidence: sure

## The driver checker ignores symbol-keyed fields its output snapshot retains
- where: src/engine/history/host-equal.ts:100 (equal)
- scenario: A checkDriver scene returns a plain event record with a stable callback in a string-keyed field and a status value under a shared symbol key. The callback makes the native snapshot fail, so the fallback copies the record including the symbol field. If the paused driver changes only that status, the checker compares the string keys, sees the same callback, and passes a driver whose output changed while paused.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: equality and baseline storage enumerate only string keys
- confidence: sure

## A projected replacement drops motion changes queued before its cue
- where: src/engine/history/then.ts:30 (sampleThen)
- scenario: In the taped replacement sequence from test/engine/voice/replaces.test.ts, schedule an explicit `next.set(a, 50, 100)` before cueing the replacement motion. The live replacement applies the already queued set at voice time 100. Seek to before the replacement cue and project to that boundary. Replaying the replacement cue supplies a velocity loan, so sampleThen skips the original run and looks only at changes added by tape replay. The pre-cue set had no owning voice when made and was never taped. The projection samples a fresh stretch instead of returning 50 at the set boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: choosing a loaned initial run also discards the patch's own change history
- confidence: sure

## A historical first probe can reverse a waking set and an older unstamped set
- where: src/engine/history/then.ts:54 (sampleThen)
- scenario: With taped history, queue an untimed set to 10 for an unprobed subject while the mix is awake. Hold the mix at rate zero and let an inert read put it to sleep, then queue an untimed set to 20 for the same subject. Sync to wake it without probing that subject. After advancing another frame, project the wake by frame number and probe the subject. The sleeping set now has a time and sits before the unstamped set in the queue. The historical read assigns both the wake time and keeps that queue order, yielding 10. A first live probe at the wake would reinsert the older set at the tie using wakeOrder and yield 20.
- evidence: read
- severity: low
- fix:
- size: line
- cause: historical sort omits wake ordering for tied changes
- confidence: likely

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 4 findings, files read: 3 -->
