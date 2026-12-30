## A scheduled out is treated as waiting for an unresolved start
- where: src/engine/time/check.ts:104 (checkPlacement)
- scenario: Cue A with `anchor: { start: { with: 'B' }, out: 500 }` before cueing B. Then cue B with `anchor: { start: { of: 'A', mark: 'out' } }`. The checker refuses B because it makes A's out depend on A's start. A's out is already readable at 500 while A waits, so B can use it and give A its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional dependency from out to start
- confidence: sure

## An expired next announcement can hide a placement cycle
- where: src/engine/time/check.ts:161 (checkPlacement)
- scenario: After syncing past an announced Lead mark, cue a voice named Lead that starts with Reply, then cue Reply with `{ with: { name: 'Lead', resolver: 'next' } }` as its start. With history retaining the announcement and neither voice placed, the checker accepts Reply on the strength of the old announcement. The resolver skips that announcement, leaving each voice waiting for the other's start.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: announcement matches ignore the next resolver's time cutoff
- confidence: sure

## An empty join silently leaves its cue waiting forever
- where: src/engine/time/anchor.ts:49 (readAnchor)
- scenario: Cue a start using `{ any: alternatives }` where the caller's configured alternatives array is empty, or build `all` the same way. The reader accepts it, but it can never supply a start or be satisfied by a later cue or announcement. The reader should reject joins with no members when reading the spec.
- evidence: read
- severity: low
- fix: src/types/place.ts
- size: design
- cause: empty member lists are accepted as anchors
- confidence: sure

## A child fades out before an external anchor on a paused owner's clock
- where: src/engine/time/place.ts:202 (outNext)
- scenario: Pause a live owner, leave a looping child under it, and announce a scored stop mark for 500 ms. Give the child `anchor: { out: { with: { score: 'music', name: 'stop' } } }`. The owner reads the same local time now and at 500, so resolving then inverting that time schedules the fade at the owner's pause. The child's fade should begin at 500, as a start anchored to the same mark does.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: anchored out discards the absolute time on a stationary clock
- confidence: sure

## A join forgets the absolute start time it got from a dropped mix
- where: src/engine/time/resolve.ts:156 (member)
- scenario: On a transport, pause an owner and anchor its child's start with `all` around one future scored announcement from another mix. Sync before the announced time, then drop the mix that announced it. The member falls back to a cached local reading without its absolute start floor, so the waiting child can start immediately. The join should preserve the placement it last got, as the same anchor outside a join does.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: the join caches local time without its floor
- confidence: sure

## Naming a score hides a sibling's start before their owner opens
- where: src/engine/time/resolve.ts:124 (answer)
- scenario: Give an owner a start at 100 and schedule its child Lead at local -20 on score music. A sibling can use `{ with: 'Lead' }` on the same score, but changing the query to `{ with: { score: 'music', name: 'Lead' } }` makes the selected sibling's start unresolved. The same pre-opening sibling start should still answer when the score is explicit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the pre-opening exception tests query scope instead of the selected voice
- confidence: sure

## Paging skips next anchors used to fit a span child
- where: src/engine/time/resolve.ts:324 (nextPicks)
- scenario: Give a waiting span child an `earliest` anchor selecting the next scored beat. With a short history window and a store, put that beat between endpoints of several same-name announcements. When paging passes the beat, the child contributes no mark to retain because nextPicks only visits placement anchors. The retained child can still resolve next from its earlier placed start, so paging can change which beat its next fit sees.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the paging visitor omits earliest
- confidence: likely

## The placement check misses a cycle through a fade-in mark
- where: src/engine/time/check.ts:117 (checkPlacement)
- scenario: Cue A at 0 with a 100 ms fade in and `anchor: { out: { with: 'B', by: -50 } }`. Cue B to start at A's `in`. The checker accepts B because A's start is fixed. With B at 100, A fades out at 50, invalidating its in mark. With B unplaced, A's out is unresolved again and its in mark returns. There is no consistent placement and the bounded settle loop can stop with an order-dependent result.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an in mark's dependency on the out edge is missing
- confidence: sure

## An owner can wait for a child's start that its own start must place
- where: src/engine/time/check.ts:99 (checkPlacement)
- scenario: Cue an owner starting with the named scored child Lead. Then cue Lead under it on that score with `anchor: { out: 500 }` and its default local start. The placement checker runs for Lead but sees no start-side dependency to check. The owner's start cannot be resolved from Lead because Lead's local start has no mix time until its owner has a start. Both remain pending.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: the dependency graph omits owner clocks
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/check.ts
src/engine/time/now.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 9 findings, files read: 5 -->
