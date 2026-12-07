## A same-name anchor with a different tag is rejected as self-dependent
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Cue a voice named pulse tagged visual with a start anchor on { name: 'pulse', tag: 'audio' } before cueing the audio voice. Validation throws that pulse waits on itself, although the visual voice cannot match the query and should wait for the audio cue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: self-match check ignores query filters
- confidence: sure

## An unrelated mix's departed voice can bypass same-name placement validation
- where: src/engine/time/place.ts:90 (checkPlacement)
- scenario: On a transport, let mix A's top-level voice named pulse depart without history. Cue mix B's first top-level pulse with { start: { with: 'pulse' } }. Validation accepts it because it finds A's departed pulse, but the unscored query in timeOf searches only B and excludes the new voice, so it never starts unless another pulse is cued in B.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: departed validation searches outside the query's mix
- confidence: sure

## A valid same-name anchor on an announced mark is rejected
- where: src/engine/time/place.ts:124 (checkPlacement)
- scenario: Announce pulse at a future timestamp, then cue the first voice named pulse with { start: { with: 'pulse' } }. The cue throws for self-dependency, although the runtime lookup excludes the voice and would find the matching announcement.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cycle validation omits announcements
- confidence: sure

## Placement validation rejects an any join that can start without its cyclic branch
- where: src/engine/time/place.ts:106 (checkPlacement)
- scenario: Cue A to start with B. At time 100, with a voice C whose start was 50, cue B to start at any of A's start and C's start. Validation follows B → A → B and throws, although the any join can already answer 50 from C and that answer lets both voices start.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: cycle detection treats every alternative as a required dependency
- confidence: sure

## An owner cued partway through puts a child's start mark before the owner exists
- where: src/engine/time/owner.ts:65 (mixTime)
- scenario: Cue an owner with start 1000 and seek 500, with a child named lead at local start 0. The inversion reports lead's start at mix time 500, before the owner opens. A sibling using { start: { with: 'lead' } } consequently receives no answer from resolve, because ownerReading rejects that time, even though lead plays when the owner opens at 1000.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/time/resolve.ts
- size: function
- cause: clock inversion extrapolates before the owner's start
- confidence: sure

## Fading an unresolved anchored voice before the first sync leaves it stuck
- where: src/engine/time/now.ts:7 (nowFor)
- scenario: Before the first sync, cue a top-level voice whose start waits on an unannounced mark and call fade({ over: 100 }). The helper returns the unresolved start, Infinity, which becomes the fade's start. The voice is now fading, so placement no longer resolves its start, and finite sync times never complete the fade or settle done.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: unresolved start used as the timestamp for an immediate fade
- confidence: sure

## A join uses a stale answer when a new matching voice has no mark yet
- where: src/engine/time/resolve.ts:106 (member)
- scenario: An all join waits on the end of the last-cued voice named lead and on a host mark. It first reads a finite lead end. Cue a newer lead that loops forever while the first lead is still present, then announce the host mark. The join starts from the old lead's end, although the default last resolver selects the newer lead with no end and no target departure occurred.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: cached answer reused for every unanswered lookup
- confidence: sure

## Score folds keep dropped mixes alive through long-lived anchors
- where: src/engine/time/resolve.ts:310 (foldOf)
- scenario: Keep an anchored voice pending on a shared transport with an all join that mentions score s and another mark that never arrives. Repeatedly add a mix with a voice on s, sync so the anchor reads it, and drop that mix. Each read adds a mixer key and cached lists to the pending voice's map. Transport drop removes the mix from future score searches but never removes its cache entry, so memory grows with the number of dropped mixes.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: strong cache keys outlive transport membership
- confidence: sure

## Seeking back and branching preserves join answers from discarded announcements
- where: src/engine/time/resolve.ts:106 (member)
- scenario: With history, cue a voice at frame 0 whose start joins marks A and B with all. Announce B ahead at 400, then at frame 100 announce A for 300. The voice is still pending but has cached both answers. Seek back before frame 100 and make a new host call that cuts off the old announcement. As the mix advances to 400, lookup cannot find A on the new branch, but the cached answer from the discarded branch starts the voice anyway.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/voice.ts
- size: design
- cause: cached join answers have no history cut
- confidence: sure

## A cross-mix placement chain settles a frame late in transport order
- where: src/engine/time/place.ts:179 (place)
- scenario: Create mix A before mix B on one transport. In A, cue a voice that starts with a named-score voice in B. In B, anchor that target's start to an announced mark. Announce the mark between syncs, then sync past its timestamp. A exhausts its placement rounds while B's target has no start. B resolves its target later in the same sync, leaving A absent from that frame even though both starts are now known. Reversing the mix creation order makes both voices start in that sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: design
- cause: placement repeats within each mix before other mixes resolve
- confidence: sure

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 10 findings, files read: 4 -->
