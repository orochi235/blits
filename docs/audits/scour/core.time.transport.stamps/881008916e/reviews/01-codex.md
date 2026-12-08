## A late call overwrites the replay phase of earlier calls in the same frame
- where: src/engine/time/transport/stamps.ts:89 (Stamps.mint)
- scenario: After a sync, make two taped control calls before reading the mix and a third after reading it, all at host time 100. The second and third entries both use the pair (100, 100), so the third overwrites the second's early flag. A read-ahead replay that stops at the frame read stops before the second call as well, producing the frame without a control change that the live frame included.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: multiple tape entries share one metadata key
- confidence: sure

## A held jump that crosses a host-time power of two replays from the wrong origin
- where: src/engine/time/transport/stamps.ts:12 (held)
- scenario: Jump from host time 2 ** 43 - 2 ** -10 on a taped transport. The forward hold is 2 ** -10 and lands at 2 ** 43. Replay subtracts held(2 ** 43), which is 2 ** -9, so a seek followed by a sync can replay the jump one host tick early and add twice the original hold to the replay lag.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts, src/engine/history/tape/ahead.ts
- size: design
- cause: hold length is recomputed from its endpoint
- confidence: sure

## A new branch overwrites the first call's frame metadata on a saved branch
- where: src/engine/time/transport/stamps.ts:95 (Stamps.put)
- scenario: Record a call at host time 100, sync again at 100, then record two calls in that second frame. Seek back to the first frame by frame number and record a new call at its host time of 100. Both futures' first calls use (100, above(100)), so the new one replaces the saved one's stamp. Switch back to the saved branch and replay it. Its two calls now carry different frame numbers, so replay inserts another frame between calls that originally ran together. When the first call is before the frame read and the second is after, this also prevents read-ahead from recognizing the second call as late in that same frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: tape timestamps do not identify branches
- confidence: sure

## Files read

src/engine/time/transport/stamps.ts

<!-- done: 3 findings, files read: 1 -->
