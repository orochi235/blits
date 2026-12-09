## Owned in placement can wait forever when its fade overlaps the owner's opening
- where: src/engine/time/place.ts:83 (settle)
- scenario: An owner opens at mix time 1000. Cue a child with `anchor: { in: 50 }` and a 100 ms fade in. The desired fade start converts to mix time 950, where `ownerReading` returns negative infinity. The finite-start guard then skips placement on every sync. The child should get a start on the extended owner clock, where a pre-opening child start is allowed, instead of remaining pending forever.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fade start uses the owner clock with its pre-opening gate
- confidence: sure

## A next start anchor with a positive offset skips its selected mark
- where: src/engine/time/resolve.ts:184 (timeOf)
- scenario: At time 0 announce beats at 100 and 300. Cue a voice with `anchor.start: { with: { name: 'beat', resolver: 'next' }, by: 100 }`. It is placed at 200. Sync at 150 while the voice is still pending. The query uses min(150, 200) as its cutoff, so it drops beat 100 and moves the start to 400. It should retain beat 100 for the start at 200.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: next cutoff compares the target mark with the follower's offset start
- confidence: sure

## A next out anchor skips the fade it scheduled when a frame crosses the mark
- where: src/engine/time/resolve.ts:184 (timeOf)
- scenario: Start a looping voice at 0 with a 100 ms fade out and `anchor.out: { with: { name: 'beat', resolver: 'next' } }`. The beats are announced for 100 and 300, and a sync at 50 leaves the voice live with its out at 100. Sync at 110. Placement runs before fades and resolves the out again with a cutoff of 110, replacing it with 300. The voice should already be 10 ms into the fade timed for 100.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: next retention covers pending starts but misses the out edge
- confidence: sure

## A known end can retire an anchor-pending voice before its start is resolved
- where: src/engine/time/place.ts:112 (settle)
- scenario: Cue a voice with `anchor: { start: { with: 'go' }, end: 200 }` and no fade out. Sync past 200 before announcing `go`, then announce it for 400. While the start was unknown, placement installed an out at 200 and the move retired the pending voice. The documented instant at the eventual start of 400 never happens, so a follower waiting for the voice's start never gets that mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: anchored end is armed before the start needed to clamp it
- confidence: sure

## A bare anchor hears another mix's announced mark on an inherited score
- where: src/engine/time/resolve.ts:288 (hears)
- scenario: Put two mixes on one transport. Have the first announce `go` on score `scene`, then cue an unowned voice in the second with `score: 'scene'` and `anchor: { start: { with: 'go' } }`. The voice follows the other mix's announcement. A query with no explicit score should stay in the asker's mix, as it does for voice marks.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited score is treated as an explicit cross-mix query for announcements
- confidence: sure

## An any join can publish a later time while a nested all can still come earlier
- where: src/engine/time/resolve.ts:66 (resolve), src/engine/time/resolve.ts:110 (leadOf)
- scenario: At time 200, a long-running voice `x` has start mark 0, `y` has yet to be cued, and `ready` is set for 600. For `any: [{ with: 'ready' }, { all: [{ with: 'x', by: 500 }, { with: 'y' }] }]`, the nested all can answer 500 if `y` is cued at 230. The join publishes 600 immediately because it gives x a lower bound of 700 by adding its offset to now. The follower's start should remain unknown because the nested all can still win at 500.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bounds for unresolved joins ignore the actual times of resolved members
- confidence: sure

## An arc anchored at in ignores a ramp applied before it starts
- where: src/engine/time/place.ts:85 (settle)
- scenario: Cue an arc with a 150 ms enter, no fade in, and `anchor: { in: 500 }`. While it is pending, call `ramp(2, 100)` from rate 1. The ramp covers all 150 ms of enter in 100 ms of mix time, so the arc should start at 400. Placement divides by the target rate 2, starts it at 425, and the enter ends at 525.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: arc enter timing assumes a constant rate
- confidence: sure

## Files read

src/engine/time/now.ts
src/engine/time/owner.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 7 findings, files read: 4 -->
