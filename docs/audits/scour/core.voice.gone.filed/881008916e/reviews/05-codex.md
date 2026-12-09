## Paging one expired voice shifts the entire unexpired history on every sync
- where: src/engine/voice/gone/gone.ts:187 (expireGone)
- scenario: With a history store and a long in-memory window, cue one short, described voice per frame. Once the window fills, each sync pages one voice from the front. The compaction then copies every younger voice down one position. Paging N successive voices with N voices in the window takes quadratic array work even though the voices finished in order. Expiring the front should have amortized cost proportional to the number of voices paged.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/history/seek/seek.ts, src/engine/history/unpage.ts, src/engine/marks/scored.ts
- size: design
- cause: eager front compaction of a flat history array
- confidence: sure

## A history store can reenter expiry while it is compacting the same gone list
- where: src/engine/voice/gone/gone.ts:172 (expireGone)
- scenario: Put two described voices in a transport's gone list and let both age out in the same sync. Have the store's synchronous page adapter write its first voice record, then notify a listener that calls transport.sync at a later host timestamp once. The nested sync can page both voices from the same list, since the outer expiry has yet to remove either. The outer expiry resumes with its original end index and reads the now-empty list, throwing on the missing voice and extending the list with an undefined entry in finally. A nested clock advance should be rejected before it changes history or deferred until the outer advance finishes.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: synchronous store callback can mutate the list being compacted
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 2 findings, files read: 2 -->
