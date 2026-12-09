## A reused plotted index can be visible to a direct probe and missing from the bounded lane fill
- where: src/engine/history/seek/places.ts:113 (place)
- scenario: Plot A with a position buffer that has room for a second subject, with both coordinate pairs inside a ball. Place B at the appended index without calling put. Build the grid with a bounded fill while B is still unpositioned, then drop B without history and place C at its freed index. Reuse makes that index positioned and its host coordinates readable immediately, as documented, but does not invalidate the grid that excluded it. A direct around read sees C inside while the grid used by bounded fills keeps omitting C until a rebuild.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: line
- cause: grid cache survives a change in position eligibility
- confidence: sure

## Replaying a placement can assign two subjects to the same plotted index
- where: src/engine/history/seek/places.ts:124 (replayPlace), src/engine/history/seek/places.ts:87 (set)
- scenario: Under taped history, place A at index 0 after the first frame, advance, then replace the plot with a list containing just B at index 0. Seek back before A's placement and play forward through it. The new plot cleared the placement bookkeeping without invalidating the tape call. Replay writes A at index 0 without removing B's mapping, so both subjects report index 0 and read B's coordinates, while the lane slot and finalizer token at that index can represent only one of them.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: recorded index lacks a plot generation
- confidence: sure

## A projection replaying a large placement batch can overflow the stack on an unrelated subject
- where: src/engine/history/seek/places.ts:139 (withPlace)
- scenario: Use a tape that retains a batch of 15,000 fresh subject IDs placed in one frame after an earlier frame with an existing subject and an around-weighted voice. Seek to the earlier frame, then project across the batch and probe the existing subject. Every replayed place adds a callable lookup over the previous lookup. The existing subject matches none of them, so one spatial lookup nests 15,000 calls and can throw a RangeError instead of reading the existing subject's position.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: design
- cause: recursive lookup per replayed placement
- confidence: likely

## Paged history retains every placed object in memory even when the host bounds the tape
- where: src/engine/history/seek/places.ts:119 (notePlace), src/engine/history/seek/places.ts:223 (prune)
- scenario: Keep a paged mix running with a bounded host tape and periodically place new object subjects after sync. As each batch leaves use, release the host references and let the tape evict its calls. Every placement still has a strong reference in placed, so collection cannot run the index finalizer. The regular history sweep skips place pruning with a pager, and the prune called on later placements receives negative infinity. Objects and index allocations accumulate for the life of the mix, even if the host no longer keeps the calls.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/plot.ts, src/engine/voice/drop.ts, src/engine/history/paging.ts
- size: design
- cause: strong placement journal with no paged retention policy
- confidence: sure

## Files read

src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 4 findings, files read: 2 -->
