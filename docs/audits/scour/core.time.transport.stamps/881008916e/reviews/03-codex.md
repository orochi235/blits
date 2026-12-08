## Same-frame late calls overwrite earlier calls' replay phase
- where: src/engine/time/transport/stamps.ts:89 (Stamps.mint)
- scenario: At host time 100, cue two voices, probe the mix, then cue a third without another sync. The second and third calls both use the key `100 100`, so the third replaces the second's `early: true` with `early: false`. When a projection replays the frame, the early-to-late boundary falls before the second cue instead of after it. A stateful patch or weight signal can therefore be sampled against the wrong set of voices.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: repeated timestamps used as per-call identity
- confidence: sure

## Alternate branches can overwrite each other's replay metadata
- where: src/engine/time/transport/stamps.ts:95 (Stamps.put)
- scenario: Make a call in a frame at host time 40, sync at 40 again, and cue before probing. The second frame's cue is stamped `above(40)`. Seek to the first frame, probe, and cue again without advancing host time. This forks the tape at the same predecessor and gives the new cue the same stamp. Switching back to the original future selects its original cue, but its metadata now marks it late and identifies the new frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: predecessor timestamps cannot identify competing entries
- confidence: sure

## Pruning can replace the surviving branch's first stamp with one from a discarded branch
- where: src/engine/time/transport/stamps.ts:110 (Stamps.prune)
- scenario: Branch A has consecutive entries stamped 40 and 100. Seek back before 40 and fork with a call at 30, then record B's next call at 100 with different frame or read-phase metadata. Select A again, replay it, and let the age window prune through stamp 40 while retaining A's entry at 100. The tape evicts B with its old fork, but the stamp map remaps both `40 100` and `30 100` to `-Infinity 100`. B's later write wins and A's surviving call has metadata from the discarded branch.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/transport.ts
- size: design
- cause: pruning remaps entries without knowing which tape entries survived
- confidence: sure

## A count-limited tape loses the replay timing of its first surviving call
- where: src/engine/time/transport/stamps.ts:102 (Stamps.of)
- scenario: Use a tape made with `createHistory` and `historyLimit: 2`. Record cues at 100, 200, and 300 within the mix's history window so the tape evicts 100 by count. Seek back before the cue at 200. The first redo lookup uses `-Infinity 200`, but the cue's metadata is still stored under `100 200`. The unsynced fallback makes the cue due immediately instead of at 200. Count eviction does not call the stamp map's age-pruning method.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: stamp lookup assumes predecessor removal happens only during age pruning
- confidence: sure

## Held-step replay reconstructs the wrong jump origin at an exponent boundary
- where: src/engine/time/transport/stamps.ts:9 (held)
- scenario: At host time `2 ** 43 - HELD`, make a taped jump. The forward step is `HELD` and lands at `2 ** 43`. Replay computes the step from that destination, where `held` returns `2 * HELD`. Subtracting it gives a host time one `HELD` before the actual jump, so the sync due check can replay the jump early and replay adds twice its original lag.
- evidence: read
- severity: low
- fix: src/engine/history/tape/tape.ts, src/engine/history/tape/ahead.ts, src/engine/time/transport/transport.ts
- size: design
- cause: recomputing a forward step from its destination
- confidence: sure

## Count eviction leaves the stamp map growing for the transport's lifetime
- where: src/engine/time/transport/stamps.ts:95 (Stamps.put)
- scenario: Keep an infinite mix history window with a tape maker that caps entries at two. Record a cue or another taped call at a distinct timestamp on each frame. The tape drops old operations by count, while the stamp map retains a new key for every call. The age-pruning path never runs for the infinite window, so even a long-running session with a constant-size tape accumulates stamp records indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/types/history.ts
- size: design
- cause: stamp lifetime is independent of tape entry eviction
- confidence: sure

## Files read

src/engine/time/transport/stamps.ts

<!-- done: 6 findings, files read: 1 -->
