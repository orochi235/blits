## Part marks use the previous frame's reduced-motion setting
- where: src/engine/marks/arcs.ts:219 (partEnd)
- scenario: Sync with a reduce callback returning false, then switch it to true and cue an arc with a 100 ms enter, 40 ms blend, and a named enter mark at 110 ms in a longer patch. Cue and mark queries can still publish that mark before the next sync because reducedNow is false. The current reduced-motion setting cuts the enter at 100, so placement and marks should exclude 110 immediately.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sampled reduction used for a host-time mark calculation
- confidence: sure

## An arc's end mark misses a programmed turn back through its start
- where: src/engine/marks/arcs.ts:279 (arcMark)
- scenario: Cue a 500 ms active arc at 0, sync to 50, and call ramp(-1, 100). The arc peaks at local 75 and will return to local 0 at mix time 200. Immediately querying its end yields no mark because its present heading is still positive and 500 is unreachable. An end anchor should be able to use the already determined return time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end prediction only considers the backward edge after the heading changes
- confidence: sure

## A coarse sync can report a fade completion after the arc already ran back to its start
- where: src/engine/marks/arcs.ts:227 (retireArc)
- scenario: With history, cue a 500 ms active arc, sync to 50, fade over 150 ms, and set rate to -1 at that frame. A sync at 120 retires the arc at 100 with played true. Syncing straight to 220 visits the completed fade first, and retireArc checks only the forward edge, retiring at 200 with played false. Both frame schedules crossed the same backward completion edge first.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade retirement arbitrates against the forward edge only
- confidence: sure

## A backdated fade can select an enter that the arc has already discarded
- where: src/engine/marks/arcs.ts:67 (arcFadePart)
- scenario: With no history, cue a 100 ms enter and an open active part, with no blend. Sync to 200 so the enter has retired, then call fade({ at: 50, over: 400 }). The historical classification picks the missing enter. The fallback evaluates the same timestamp on the unchanged clock and picks the missing enter again, suppressing the active and cutting the pose instantly. The still-available active should carry the remainder of the fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: availability fallback reclassifies the cut timestamp instead of choosing an available part
- confidence: sure

## A throwing replacement velocity callback leaves an arc installed after its cue fails
- where: src/engine/marks/arc-cue.ts:134 (cueArc)
- scenario: Play a tagged function patch on a subject and sample it. Give its velocity callback a recoverable error, then cue an arc whose immediate enter spring replaces that tag for the same subject. Preflight checks the replacement spec without reading the source velocity. The child cue calls the velocity callback after the owner has joined, so the call throws and leaves the arc owner in the mix without returning its handle. A failed cue should leave no arc behind.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/replaces.ts
- size: design
- cause: child replacement reads run after the owner is committed
- confidence: sure

## Reversing a voice hides custom marks it already reached going forward
- where: src/engine/marks/marks.ts:238 (insideOf)
- scenario: With history, cue a 300 ms voice with a custom mark at 25, sync to 100, then set the handle rate to -1. The mark at 25 disappears from a query for the elapsed interval. Its timestamp was already fixed by the forward pass and should still be listed. The current direction should rule out future forward marks without deleting that historical crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current direction is checked before looking for a historical forward crossing
- confidence: sure

## A reversing arc can publish an in mark after its end
- where: src/engine/marks/arcs.ts:269 (arcMark)
- scenario: Cue a 500 ms active arc with no enter and fade: { in: 300 }. Sync to 50 and set rate to -1. The end mark predicts retirement at 100, but in is still published at 300 because its cutoff checks the now unreachable forward edge. The arc will never finish fading in, so an anchor should get no in mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in and end use different retirement boundaries
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 7 findings, files read: 3 -->
