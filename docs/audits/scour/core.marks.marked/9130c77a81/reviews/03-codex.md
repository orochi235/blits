## A named layered cue keeps a stale in mark after a layer is retimed

- where: src/engine/marks/marked.ts:52 (MarkIndex.touch)
- scenario: Play a named two-layer cue with a 100 ms fade-in, sync at 0, and call marks to warm the index. Before the fades complete, schedule one of the returned layer handles to fade out at 50 ms. The named boundary's in mark still appears at 100 ms in the index, although markOf now returns undefined because one layer never reaches its in mark. Touch walks the layer's owners but the boundary is its sibling. The public play pattern and named in mark are exercised in test/values/motion/show.test.ts.
- evidence: read
- severity: medium
- size: design
- cause: missing layer-to-boundary invalidation
- confidence: sure

## A pre-frame reduced-motion query can leave retained arc marks stale

- where: src/engine/marks/marked.ts:140 (MarkIndex.flush)
- scenario: With history and a dynamic reduce callback, play an arc with a 100 ms enter, a 40 ms blend, and an enter voice with a custom mark at 115 ms as in test/engine/marks/arcs.test.ts. Let the arc finish under full motion and query its retained marks. Switch reduce to true and query again before syncing. This rebuild records reduced true but partEnd still allows the mark because reducedNow is false. Sync while history still retains the arc. A fresh walk now omits the mark because the part ends at 100 ms, but the index sees the same reduce value and the retired voices are no longer in the due queue to invalidate that entry.
- evidence: read
- severity: medium
- size: line
- cause: cache key omits the sampled reduction flag
- confidence: sure

## A throwing reduce callback can leave the mark index empty after recovery

- where: src/engine/marks/marked.ts:179 (MarkIndex.rebuild)
- scenario: Cue an ordinary finite voice and make a dynamic reduce callback throw once during mark calculation, after returning false for the initial check in flush. The callback can fail this way as exercised in test/engine/voice/due.test.ts. Catch the first marks call's exception and retry the same window after the callback recovers. The rebuild cleared its pending flag before calling entriesOf and never published its entries, so the retry returns an empty index instead of the voice's marks. The incremental path also invalidates old tokens before completing the calculations, so a failed batch can lose or miscount entries.
- evidence: read
- severity: medium
- size: function
- cause: index state committed before mark calculation succeeds
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/scored.ts

<!-- done: 3 findings, files read: 2 -->
