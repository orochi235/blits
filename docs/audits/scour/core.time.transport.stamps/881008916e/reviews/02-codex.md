## A branch can overwrite the replay stamp of a different branch
- where: src/engine/time/transport/stamps.ts:95 (Stamps.put)
- scenario: Sync twice at host time 100 and record two cues in the second frame. After advancing, seek to the first 100 frame and record a different cue immediately. The first old cue and the new cue both have the same predecessor and stamp 100. Switch back to the old future and replay it. The first old cue takes the new cue's frame number, but the second still has the old frame number, so replay runs the two old cues in separate frames, inserting a held host step between calls originally made together.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: timestamp pair is shared by different tape entries
- confidence: sure

## A late call erases the read boundary between calls in one frame
- where: src/engine/time/transport/stamps.ts:89 (Stamps.mint)
- scenario: In the frame at 100, cue two voices before the first probe, with a stateful weight on one voice, then record a third cue after the probe. Advance, seek to before 100, and project ahead through it. The second and third cues both have the pair (100, 100), so the second cue inherits the third cue's late flag. The projection stops for the subject's frame read before the second cue, whereas the live read saw both early cues.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: distinct same-frame calls share one metadata slot
- confidence: sure

## Pruning can give the surviving branch a discarded branch's stamp
- where: src/engine/time/transport/stamps.ts:110 (Stamps.prune)
- scenario: Record branch A with calls stamped 50 and 100. Fork before both and record branch B with calls stamped 40 and 100. On B, pause at host time 40 so its second call has mix time 40. Switch back to A and let history prune at a stamp between 50 and 100. The tape drops B with its fork point and retains A's second call. The stamp map instead rekeys both second calls to (-Infinity, 100), and the later-recorded B stamp wins. Seeking back and projecting ahead can now apply A's retained call before mix time 100 because the due check sees B's mix time 40.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: pruning rekeys discarded entries as though the tape retained them
- confidence: sure

## Stamp metadata outlives entries evicted by a bounded tape
- where: src/engine/time/transport/stamps.ts:66 (Stamps.made)
- scenario: Supply a tape created with historyLimit: 10, pause the mix, and keep syncing advancing host times while recording one cue or control change per frame. The tape evicts its oldest entries, while the mix-time pruning threshold stays fixed. Every new host timestamp adds a map entry, and none is released with the tape eviction, so metadata grows indefinitely even though the tape holds only ten calls.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: metadata cleanup relies on time pruning instead of tape entry lifetime
- confidence: sure

## Replay calculates the wrong hold when a jump crosses a host-time precision boundary
- where: src/engine/time/transport/stamps.ts:9 (held)
- scenario: Set a taped transport to jump on seek and sync at host time 2 ** 43 - 2 ** -10. A forward seek jumps by 2 ** -10, landing at host time 2 ** 43. On replay, held() at the landing time yields 2 ** -9. The replay therefore treats the jump as due 2 ** -10 ms before its original starting host time and advances the host offset by twice the recorded hold.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts, src/engine/history/tape/ahead.ts
- size: design
- cause: hold duration is recomputed from the landing timestamp
- confidence: sure

## Capacity eviction makes the first retained call look unsynced
- where: src/engine/time/transport/stamps.ts:102 (Stamps.of)
- scenario: Use a tape with historyLimit: 1 and a mix history window that still covers frames at 50, 100, and 200. Record a cue at 100 and another at 200, so the tape evicts the first cue. Seek to frame 50 and project to 150. The tape exposes the cue at 200 with no predecessor, while its metadata is still keyed by (100, 200). The lookup falls back to the unsynced stamp, so projection applies the cue due at 200 by time 150.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: first-entry lookup assumes only time pruning can remove its predecessor
- confidence: sure

## Files read

src/engine/time/transport/stamps.ts

<!-- done: 6 findings, files read: 1 -->
