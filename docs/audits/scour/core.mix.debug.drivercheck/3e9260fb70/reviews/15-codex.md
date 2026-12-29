## Independent prefix reuse merges objects that stopped sharing
- where: src/engine/mix/debug/baseline.ts:105 (reusePrefix)
- scenario: A driver returns two event logs that initially share an event object. In the next frame one log has replaced that event with a separate, equal record. Both prefixes can reuse the same saved node because the guard checks only fresh-to-saved mappings. The shared-transport run can produce the identical two distinct records as the solo run and still fail comparison against the rebuilt solo output. The earlier ruling's premise no longer holds because the checker now uses alias-sensitive sameOutput.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: prefix reuse lacks a reverse alias check
- confidence: sure

## A growing log's back-reference points to the previous frame after reconstruction
- where: src/engine/mix/debug/baseline.ts:58 (Path.saveArray)
- scenario: A log starts with an event containing a reference to its owning log and then appends a second event. The prefix comparator pre-pairs the old and new log roots, so it accepts the back-reference without checking the roots' lengths. The reused event rebuilds its reference to the one-entry frame while the outer log rebuilds to two entries. An otherwise identical shared-transport output fails comparison.
- evidence: read
- severity: low
- fix: src/engine/history/host-equal.ts
- size: function
- cause: prefix reuse keeps back-references to the old root
- confidence: sure

## A map and its sibling log lose their shared reference in the baseline
- where: src/engine/mix/debug/baseline.ts:32 (Path.save)
- scenario: A driver returns an event array and a Map that indexes that same array by channel. Even at frame zero the baseline rebuilds the outer array field but leaves the Map pointing to the original snapshot array. The raw shared-transport snapshot preserves the alias, so the checker reports a difference between identical runs. The earlier ruling cites a comparator that ignores Map entries and alias identity, but sameOutput now compares both.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: mixed rebuilding and passthrough of one object graph
- confidence: sure

## The new-branch comparison expects unrelated future calls that the fork discards
- where: src/engine/mix/debug/driver-replay.ts:102 (seeksAgain)
- scenario: A restoring scene starts a second voice once during frame work, after the branch point, and supplies a separate taped impulse as DriverRun.call. The dummy host call forks before both, so neither recorded call plays on the new branch. The one-time scene cue has already run and is not issued again. The checker compares against the straight-through run with only the impulse omitted, where the second voice was still cued, and reports a correctly branched driver as broken.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: branch reference is a straight run with different host calls
- confidence: sure

## Size violations in the shared scene are never sampled
- where: src/engine/mix/debug/drivercheck.ts:195 (checks)
- scenario: A driver returns the same output in both modes but keeps a duplicate queue on a shared transport and goes over its declared limit there. Only the dedicated solo run samples size, so the checker passes the shared run even though its size exceeded the per-frame bound. The same gap applies to violations reached only during seek or pause.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: design
- cause: size checks are isolated to solo forward playback
- confidence: sure

## A size supplied only by the shared run can omit its mandatory limit
- where: src/engine/mix/debug/drivercheck.ts:273 (checks)
- scenario: A driver exposes size for its shared-transport queue and omits it for the solo implementation. If it forgets the queue's limit, the checker returns no problem because checksSize comes exclusively from the solo run. The documented requirement applies to any run that provides size.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: function
- cause: limit validation is gated by another run's optional method
- confidence: sure

## Mismatch diagnostics hide Map, Set, and Date values
- where: src/engine/mix/debug/outputs.ts:116 (difference)
- scenario: The callable-plus-Map fixture in test/engine/mix/debug/drivercheck.test.ts compares a Map containing value 1 with a Map containing value 0. The checker detects the mismatch, but the renderer and difference walker use enumerable own keys, so both sides print the same empty record and the message gives no differing entry. The Date and Set variants of that fixture have the same problem.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: diagnostic traversal does not follow the output comparator
- confidence: sure

## A loop implemented with an explicit seek leaves invalid frame numbers in the replay line
- where: src/engine/mix/debug/driver-run.ts:64 (run.frame)
- scenario: A scene plays a short score twice, using the repository's documented whole-score loop pattern of a seek back to the start and a rate write in its host frame callback. In a 16-frame test, a lap at frame 8 can discard frames 1 through 8, but none of the recorded Stood entries are removed because the checker trims only around an active drive. The seek check then picks the old frame 4 from its putative longest stretch and can throw because that frame number no longer exists.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay line tracks drive state without tracking explicit seeks
- confidence: sure

## Map and Set entries defeat prefix sharing in cumulative logs
- where: src/engine/mix/debug/baseline.ts:108 (reusePrefix)
- scenario: A cumulative driver log appends a Map of channel values each frame, using the same Map output type as the checker tests. Prefix comparison introduces temporary iteration arrays into its object-pair table while comparing each Map. These arrays were never saved, so reusePrefix rejects an otherwise unchanged prefix. A run that keeps appending retains a fresh copy of every preceding entry at each frame, which makes retained baseline storage grow quadratically. Set entries take the same path.
- evidence: read
- severity: low
- fix: src/engine/history/host-equal.ts
- size: function
- cause: temporary comparator arrays are mistaken for snapshot nodes
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 9 findings, files read: 5 -->
