## A rejected replacement part leaves its arc and earlier parts cued
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Sync the mix, then cue a future-starting arc whose enter layers include a fresh spring with explicit subjects and replaces, after an ordinary enter layer. Preflight accepts the replacement because it belongs to enter. The actual cue rejects it because the arc clock has not reached 0, after the owner and first layer have already been installed. The failed call should leave no arc or parts behind.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: replacement preflight checks part number instead of actual placement
- confidence: sure

## The final part advertises internal marks after its arc ends
- where: src/engine/marks/arcs.ts:164 (partEnd)
- scenario: Give an arc an exit with a 300 ms patch, a 100 ms part duration override and a named mark 200 ms into the patch. Before the arc ends, marks and book can advertise that exit mark at exit start plus 200 ms. The arc retires the exit at exit start plus 100 ms, so the mark should never be advertised. A shortened active-only arc has the same problem.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the final segment returns an infinite cutoff
- confidence: sure

## An arc reports an in mark after it has been cut off
- where: src/engine/marks/arcs.ts:195 (arcMark)
- scenario: Cue an arc with a 200 ms enter, then at mix time 50 fade it out immediately under history. Its marks still list in at 200, although the enter was cut off at 50 and never finished. An early scheduled fade likewise leaves this phantom mark available for booking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the in branch returns before checking the fade or retirement
- confidence: sure

## A fade ending exactly with the exit reports that the arc did not finish playing
- where: src/engine/marks/arcs.ts:175 (retireArc)
- scenario: Give an arc a 100 ms hold and 100 ms exit. At 150 start a fade over 50 ms. Syncing to 200 takes the fade-completion branch and leaves played false despite the exit running to its end. A fade ending at 201 with otherwise identical controls marks it played at 200.
- evidence: read
- severity: low
- fix:
- size: line
- cause: a strict comparison awards ties to fade completion
- confidence: sure

## An arc can retire after the end advertised by its marks
- where: src/engine/marks/arcs.ts:215 (arcMark)
- scenario: With history on, cue an arc ending at 200 and schedule a zero-length fade at 300. The plan advertises end at 200. Sync straight to 300 and the due fade immediately retires the arc at 300 before arc settlement runs, so end changes to 300. With a sync at 200 first it ends at 200 as advertised.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/fade.ts
- size: function
- cause: instant scheduled fades bypass natural arc completion
- confidence: sure

## A named mark disappears when a backward child runs forward on a backward owner
- where: src/engine/marks/marks.ts:142 (insideOf)
- scenario: At mix time 0 cue an owner with rate -1 and seek 400. Cue a child under it at local start 400 with rate -1, seek 0, a 200 ms patch and a named mark at 50. The two reversals make the child advance from 0 and reach 50 at mix time 50. The direction check accepts it, but timeAt uses the forward-only inverse of the child's own negative rate and returns Infinity, so the mark is missing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: named marks use timeAt instead of the direction-aware inverse
- confidence: sure

## A voice advertises a fully-in mark even when its natural fade starts earlier
- where: src/engine/marks/marks.ts:104 (inOf)
- scenario: Cue a 100 ms patch with fade.in of 300 ms, fade.out of 20 ms and no freeze. Before the first pass ends, the plan lists in at 300 even though out is 100 and end is 120. Once the natural fade starts the in mark disappears. A book looking 300 ms ahead can hand off a mark that the voice cannot reach.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pre-fade cutoff ignores the predicted natural out
- confidence: sure

## A one-sided freeze hides the natural out for a voice that runs out in the other direction
- where: src/engine/marks/marks.ts:98 (outrunsFade)
- scenario: Cue a forward 100 ms voice with freeze before and schedule a fade at 300. With frames reaching 100 first, the voice begins its natural fade at 100 because it does not freeze after. Its marks instead predict out at 300, and jumping straight to 300 also lets the scheduled fade win.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: outrunsFade treats either freeze direction as preventing natural exhaustion
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts

<!-- done: 8 findings, files read: 5 -->
