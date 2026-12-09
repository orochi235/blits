## Retired voices accumulate while a transport stays paused
- where: src/engine/voice/gone/gone.ts:158 (expireGone)
- scenario: Pause a mix with finite history at rate 0, keep syncing, and repeatedly cue and cut short-lived voices while the clock is held. Each retirement is decided at the same mix time. Its reachedTo never becomes less than the time-based reach, so the voice and its index entries stay in memory even after the frames that can find it playing have aged out by host time. With a store, described voices do not page out either.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/gone.ts, src/engine/mix/move.ts
- size: design
- cause: retirement expiry ignores the retained frame sequence
- confidence: likely

## Long-group lookups keep an unbounded cache of value-key misses
- where: src/engine/voice/gone/filed.ts:239 (Filed.ask)
- scenario: Keep a looping voice naming more than 4,096 string IDs and use probe to preview candidate IDs outside the selection, for example as a host pages through successive result sets without adding those candidates to the mix. Each fresh ID that matches no group gets a strong seen entry. No list was created for it, so no unfile or sweep removes it, and the looping group prevents the cache reset. Memory grows with all candidate IDs ever checked.
- evidence: read
- severity: medium
- size: design
- cause: uncapped strong caching of membership misses
- confidence: sure

## Sweeping overlapping dead groups can stall a sync
- where: src/engine/voice/gone/filed.ts:183 (Filed.sweep)
- scenario: Cue hundreds of layers that name the same 1,023 subjects and one distinct subject each, then retire the layers together. Each layer has its own group and every common subject has an array containing all the groups. Removing each group shifts almost the whole array for each common subject. The sweep charges one unit per subject entry regardless of array length, so even a floor-sized sweep does millions of moves as overlap grows.
- evidence: read
- severity: medium
- size: design
- cause: sweep budgets entries while removal cost grows with overlap
- confidence: sure

## A seek can leave expiry scanning an obsolete retirement gap indefinitely
- where: src/engine/voice/gone/gone.ts:155 (expireGone)
- scenario: Cue a long voice before a stream of short voices, then seek back to a frame after the long voice retired. The seek rebuilds gone in cue ID order, so that late retirement precedes many earlier ones and add records the gap in slack. Keep retiring short voices as playback advances. Even after both ends of the original gap have expired and the remaining list is chronological, a continuously nonempty history never resets slack. Every sync can scan the entire current history window if the old gap was as wide as that window.
- evidence: read
- severity: medium
- size: design
- cause: retirement disorder bound is never reduced after partial eviction
- confidence: sure

## Files read
src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 4 findings, files read: 2 -->
