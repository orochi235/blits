## Automatic tape eviction loses the surviving head's stamp when it removes several entries
- where: src/engine/history/tape/tape.ts:211 (record)
- scenario: A custom TapeMaker without idAt keeps calls at 0, 10, 20 and 30, then enforces its own retention window inside recordEntry at 100, dropping the calls at 0 and 10. The surviving head at 20 was keyed by predecessor 10. record passes the old second call at 10 to Stamps.prune, so it repairs the key for predecessor 0 instead. When the tape is next at depth zero, the head at 20 looks unsynced and can play before its recorded frame. The surviving head should keep its original mix time, host time and frame.
- evidence: read
- severity: medium
- size: function
- cause: assumes eviction advances the head by at most one old entry
- confidence: sure

## Replay runs calls from a grouped rebase's resume frame before the pause has elapsed
- where: src/engine/history/tape/tape.ts:498 (replay)
- scenario: Sync at 0 and 100, call `m.call('pause', () => m.rebase())`, resume with a sync at 200, and use another `Mix.call` in that resume frame to add an entry to a driver log. Seek to 0 and clear the log through onSeek. Sync just 150 ms past the replay's starting timestamp. Replay encounters the resume frame at its held-step stamp near 100, records the remaining pause in replayRebaseGap, and immediately redoes both the rebase marker and the log call. The mix clock should be held at 100 and the log call should still be pending until the recorded resume at 200.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: the recorded rebase gap delays clock advance but leaves the resume frame eligible for replay
- confidence: sure


## A grouped call loses the initial read phase of a mix it drops
- where: src/engine/history/tape/tape.ts:149 (record)
- scenario: On a shared transport, probe B in a frame, then run a Mix.call on A whose callback cues a voice on B and drops B from the transport. The original cue is late because B was already read. Seek back before that frame and replay the call without a separate host probe of B. The replay restores the original read phase only for mixes that were still members after the callback returned. B was removed by the callback, so the replay marks its cue early and changes whether that cue belongs to the recorded frame's first read.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts
- size: function
- cause: replay phase restoration uses post-call transport membership
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 3 -->
