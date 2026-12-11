## Fading a show layer leaves the named boundary's in mark cached
- where: src/engine/marks/marked.ts:52 (MarkIndex.touch)
- scenario: Start a named show cue at mix time 0 whose kind returns two 300 ms layers, each with a 100 ms fade-in. Sync to 10 ms and query marks to warm the index, then schedule a fade-out at 50 ms through the second layer's handle in the returned show's cues. Before another sync, query the same window. A fresh read omits the named boundary's in mark because the second layer will start fading out before its fade-in finishes. The indexed read keeps the old mark because the boundary is a sibling of the touched layer.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: missing invalidation for cue-layer dependencies
- confidence: sure

## A throwing reduce callback can leave the mark index incomplete on retry
- where: src/engine/marks/marked.ts:179 (MarkIndex.rebuild)
- scenario: Cue an ordinary finite voice with a fade-in and call marks. Let the reduce callback throw once during fade-mark calculation after the initial reduced-motion check succeeds. The rebuild has already cleared its pending flag but has yet to publish its entries. Catch the error, let reduce return its usual value again, and call marks for the same window without moving the mix. The retry returns no voice marks instead of the full set. An incremental refresh can also lose dirty entries and corrupt its stale count because it changes tokens and counts before evaluating the callback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: index metadata committed before mark evaluation succeeds
- confidence: sure

## A pre-sync marks query can preserve blended arc marks after reduced motion takes effect
- where: src/engine/marks/marked.ts:140 (MarkIndex.flush)
- scenario: With history enabled, run an arc to completion with a 100 ms enter segment backed by a 300 ms patch, a 100 ms blend, and an enter custom mark at 125 ms. The gone enter part's mark is inside the blended cutoff at 150 ms. Set the reduce callback's flag and query marks before the next sync. This rebuilds with the old blend cutoff. Sync, then query the same window while the arc is still in history. A fresh read cuts the enter part off at 100 ms and omits the mark, but the index still lists it because it has already recorded the callback's new flag and the gone part is not visited on sync.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cache tracks the live reduce flag but omits the frame's reduced-motion state
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/scored.ts

<!-- done: 3 findings, files read: 2 -->
