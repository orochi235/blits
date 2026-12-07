## A future arc can throw after its owner has already been cued
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Schedule an arc for a future host timestamp with an enter spring that names subjects, uses replaces, and supplies a finite part duration. Arc preflight accepts the enter as immediate. The actual child cue sees its start at zero ahead of the pending owner's clock and throws, leaving the already-cued owner behind.
- evidence: read
- severity: medium
- size: function
- cause: preflight checks the part number instead of actual placement
- confidence: sure

## A final arc part publishes marks past the lifetime of the arc
- where: src/engine/marks/arcs.ts:163 (partEnd)
- scenario: Cue an active-only arc with hold 100 and an active voice with a 300 ms patch and an inner mark at 200. Before playback, marks lists the child's inner mark at 200 and its coast at 300 because the last part has an infinite cutoff. The arc retires the child at 100, so neither mark is reached. Keeping history can also leave predictions past a nonfinal part's end when the whole arc fades first.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: the part cutoff excludes the owner's retirement
- confidence: sure

## A last-frame freeze on the opposite edge makes a scheduled fade start after the voice should have ended
- where: src/engine/marks/marks.ts:97 (outrunsFade)
- scenario: Cue a forward 100 ms voice with freeze 'before' and a fade scheduled at 200. A sync that jumps from 0 to 250 starts the fade at 200 because outrunsFade requires both freeze flags to be false. Stepping through 100 starts the natural fade at 100, when the forward voice runs out. The predicted out also uses 200, even though the forward voice only freezes at its first frame.
- evidence: read
- severity: medium
- size: line
- cause: cutoff checks both freeze edges instead of the playback edge
- confidence: sure

## A voice can list full fade-in after its natural fade has already begun
- where: src/engine/marks/marks.ts:102 (inOf)
- scenario: Cue a 100 ms voice with fade.in 200 and fade.out 200, and query marks before advancing. It lists in at 200, though its natural fade starts at 100 and clamps the fade-in there. The in mark disappears after playback notices the fade, but a booker can already have taken it.
- evidence: read
- severity: medium
- size: function
- cause: fade-in cutoff ignores the natural out before it is materialized
- confidence: sure

## An arc lists a full fade-in after it has been cut
- where: src/engine/marks/arcs.ts:195 (arcMark)
- scenario: Start an active arc with a 200 ms owner fade-in, then fade it out at 50 over 20 ms. Its in mark stays at 200 even after the handle is done at 70, although the owner froze the fade-in at 50 and never got fully in.
- evidence: read
- severity: medium
- size: function
- cause: the arc's in mark ignores its fade and retirement cutoffs
- confidence: sure

## A dropped mix's named announcement still appears in a sibling mix's marks
- where: src/engine/marks/listed.ts:12 (listed)
- scenario: On a transport with two mixes, have the first announce a future timestamp on a named score and drop it. Query that timestamp on the sibling and on the transport. The sibling still lists the dropped mix's announcement because any named score passes its filter, while the transport correctly hides it.
- evidence: read
- severity: medium
- size: line
- cause: mix-level announcement filtering omits membership
- confidence: sure

## Moving a plain owner's pending start leaves its children's indexed marks stale
- where: src/engine/marks/marked.ts:59 (MarkIndex.touch)
- scenario: Cue a plain owner with an unresolved start anchor and a child at local time 0, then query marks to build the index. Announce the anchor for a future time and cue another voice with an anchor to run placement before the next sync. Placement sets the owner's start, but the index dirties only the owner. A subsequent marks query omits the child's now-fixed start until the next frame visits it.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: placement invalidation follows owners upward and skips ordinary children
- confidence: sure

## Retiming an owner leaves indexed marks stale for its retired children
- where: src/engine/marks/marked.ts:50 (MarkIndex.touch)
- scenario: With history, cue two children under an owner, explicitly fade one out, sync to prune it into gone, and query its start mark to build the index. Change the owner's rate while its other child keeps it alive. The retired child still points to the owner, so a full scan recomputes its start on the new clock, while the index keeps the old timestamp because the retired child has been removed from the owner's children.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/marks/marks.ts
- size: function
- cause: gone entries still read an owner clock that no longer invalidates them
- confidence: sure

## An arc can retire late when a frame crosses its end and a later instant fade
- where: src/engine/marks/arcs.ts:172 (retireArc)
- scenario: Cue an arc whose exit ends at 200 and schedule fade at 300 with over 0. Jump from time 0 to 350. The scheduled fade retires the arc directly at 300 before settleArcs can retire it at 200, and played resolves false. A frame at 210 first retires it at 200 with played true.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/fade.ts
- size: function
- cause: instant fades bypass the arc's natural-end arbitration
- confidence: sure

## Pausing an arc during its exit fade can switch its pose back to active
- where: src/engine/marks/arcs.ts:44 (cutsHold)
- scenario: Cue an active part followed by an exit at 100. Start a 100 ms fade at 120 during the exit, sync to 130, then pause the arc with handle.rate = 0. The paused clock maps its already-passed hold end to 130, so the existing fade at 120 is reclassified as cutting the hold. With history keeping the parts, the pose switches from exit to active, and the coast mark disappears.
- evidence: read
- severity: medium
- size: function
- cause: an existing fade is reclassified through the current inverse clock
- confidence: sure

## Anchoring an arc's in mark places the start without allowing time for enter
- where: src/engine/marks/arc-cue.ts:98 (cueArc)
- scenario: Cue an arc with a 100 ms enter, no owner fade-in, and anchor.in at 500. The generic owner placement subtracts only fade.in, so the arc starts at 500 and its in mark lands at 600. An in anchor at 500 should place the arc so its enter ends there.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: arc placement uses the ordinary fade-in offset
- confidence: sure

## A reached inner mark is replaced with a different timestamp after a rate change
- where: src/engine/marks/marks.ts:135 (insideOf)
- scenario: Cue a 400 ms voice at time 0 with an inner mark at 60. Sync to 100, then set its rate to 0.5. The mark was reached at 60, but insideOf extrapolates the new clock back to the start, treating it as if it began at voice time 50, and now reports the mark at host time 20. A mark at 40 instead disappears.
- evidence: read
- severity: medium
- size: function
- cause: first-crossing lookup uses only the latest clock segment
- confidence: sure

## Returning to normal motion mid-blend cannot restore an arc part retired under reduced motion
- where: src/engine/marks/arcs.ts:144 (settleArcs)
- scenario: Use the supported reduce callback without history. Cue an enter of 100 ms followed by active with a 100 ms blend. Sync just past 100 with reduce true, which retires enter immediately. Turn reduce off and sync at 110, when enter should still supply 40% of the blend. Only the active part remains and its ramp supplies 60%, producing a dip.
- evidence: read
- severity: low
- size: line
- cause: retirement uses a temporary reduced-motion blend width
- confidence: sure

## An arc retired by an ancestor still lists later coast and out marks
- where: src/engine/marks/arcs.ts:204 (arcMark)
- scenario: With history enabled, cue a finite arc under a plain owner so the arc's hold is due to end at 300. Fade the owner out instantly at 100. Retirement recursively ends the arc at 100 without setting its own fade, so its end becomes 100 but its coast and out still report 300, a boundary it never reached.
- evidence: read
- severity: medium
- size: function
- cause: arc transition marks ignore an earlier recorded retirement
- confidence: sure

## A fade ending exactly at the arc's natural end resolves played as false
- where: src/engine/marks/arcs.ts:175 (retireArc)
- scenario: An arc's exit runs from 100 to 200. At 150 start fading the arc over 50 ms, then sync to 200. The fade completion takes the equality branch and retires it without marking it played even though the exit ran to its end. Fading over 51 ms lets that same frame resolve played true.
- evidence: read
- severity: low
- size: line
- cause: natural end loses the retirement tie
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts

<!-- done: 15 findings, files read: 5 -->
