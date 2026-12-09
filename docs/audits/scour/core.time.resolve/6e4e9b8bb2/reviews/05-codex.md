## An owned voice can wait forever for an in placement near its owner's opening
- where: src/engine/time/place.ts:83 (settle)
- scenario: Start a unit-rate group at 1000 and cue its child with `anchor: { in: 50 }` and `fade: { in: 100 }`. The calculated fade start is 950 on the mix clock. Reading the owner's clock there returns negative infinity, which the placement discards on every pass. The child stays pending even after the group opens. A finite pre-opening placement on the extended clock (as supported for sibling starts), or a fade shortened to fit the opening, would allow the child to play.
- evidence: read
- severity: medium
- size: function
- cause: gated owner clock used to convert a pre-opening fade start
- confidence: sure

## A cross-mix anchor chain can miss the sync that resolves its source
- where: src/engine/time/place.ts:70 (settle)
- scenario: Make mix A before mix B on one transport. On A, cue a voice that starts with B's scored `bridge`. On B, cue `bridge` to start with a scored host mark that has not arrived yet. Announce the mark and sync at its timestamp. A runs placement before B and still sees an unresolved bridge. B fixes its start later in the same sync, but the local placement rounds never revisit A, so A's voice misses its first frame. Creating the mixes in reverse order lets both start on that sync.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/mix/move.ts
- size: design
- cause: placement settles one mix at a time
- confidence: sure

## A mark announced as now before the first sync cannot start its follower on that sync
- where: src/engine/time/resolve.ts:268 (timeOf)
- scenario: In a single mix, call `mix.announce('go')` before the first sync and cue a voice with `anchor: { start: { with: 'go' } }`. On the first `sync(1000)`, the transport already has the host timestamp, but placement treats the mark's still-unset `at` as unknown. The move lands the mark afterward without repeating placement, so the voice waits until another sync even though the mark is already at 1000.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/announce.ts
- size: function
- cause: announced times are initialized after placement reads them
- confidence: sure

## An arc's in anchor misses its target when the pending arc has a rate ramp
- where: src/engine/time/place.ts:85 (settle)
- scenario: Cue an arc with a 100 ms enter, no fade-in and `anchor: { in: 1000 }`. While pending, call `arc.ramp(2, 100)` from its initial rate of 1. Placement divides the enter by the destination rate and starts the arc at 950. Its first 50 ms advance the enter by only 62.5 ms, so its in mark lands around 1023 instead of 1000.
- evidence: read
- severity: medium
- size: function
- cause: arc placement uses the ramp's destination rate as a constant speed
- confidence: sure

## A paused owner can start an anchored child ahead of its target mark
- where: src/engine/time/resolve.ts:91 (resolve)
- scenario: Keep a long-running child under a group, pause the group's clock at local time 200, then announce a beat on a score at a future host timestamp. Cue a second child under the paused group with `anchor: { start: { with: { score: 'music', name: 'beat' } } }`. The future beat converts to local time 200, the same as the group's current reading. Equality on a stationary clock qualifies as a start, so the second child can show its opening pose immediately, before the beat.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/time/owner.ts
- size: design
- cause: converting an absolute mark to a flat owner clock loses its time ordering
- confidence: sure

## An end placement can retire a pending voice before its start is known
- where: src/engine/time/place.ts:110 (settle)
- scenario: Cue a voice with `anchor: { start: { with: 'go' }, end: 100 }` and no fade, then sync through 100 before announcing `go` at 200. While the start is unresolved it is infinite, so the start clamp is skipped and an out at 100 is published. The pending-voice fade path can retire the voice there, leaving nothing to place when `go` arrives. The placement contract says an end before the start makes the voice an instant at its start, which in this case is 200.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: the end edge can take effect before the start needed to clamp it is known
- confidence: sure

## A pending next anchor can skip the beat it was placed after
- where: src/engine/time/resolve.ts:184 (timeOf)
- scenario: At time 0, announce matching beats at 100 and 500, then cue `anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 200 } }`. The initial start is 300. Sync at 150 and the search lower bound becomes 150 even though the first beat's placement is still ahead at 300. The resolver selects the 500 beat and moves the start to 700. The pending placement loses the mark it was already waiting on because the cutoff compares the unshifted mark with the shifted start.
- evidence: read
- severity: medium
- size: function
- cause: the pending next cutoff uses placement time in the mark's time domain
- confidence: sure

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 7 findings, files read: 4 -->
