## A delayed arc can be left partially cued when its enter uses replaces
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Cue an arc for a future start with a duration-limited enter spring that names subjects and uses replaces. Preflight accepts the enter by passing true to checkReplaces. The actual child cue sees local time below zero and rejects that same replacement after mix.owns has installed the arc owner. The failed call should leave no arc behind.
- evidence: read
- severity: medium
- size: function
- cause: preflight treats every enter as starting immediately
- confidence: sure

## An arc can list custom marks its final part will never reach
- where: src/engine/marks/arcs.ts:158 (partEnd)
- scenario: Cue an arc with only an active patch of duration 300 ms, hold 100, and a named mark at 200 ms. Before the arc ends, marks and anchors can see the child's named mark at 200, because the child freezes after its passes and partEnd returns Infinity for the last part. The owner retires that child at 100, so the mark is unreachable.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: final part cutoff ignores owner retirement
- confidence: sure

## An arc reports an in mark after it has already been cut
- where: src/engine/marks/arcs.ts:195 (arcMark)
- scenario: Cue a named arc with a 200 ms enter, then start a 20 ms fade at local time 50. The arc still reports in at 200 even though its end is at 70 and it never reaches the end of its enter.
- evidence: read
- severity: medium
- size: function
- cause: in mark bypasses the fade cutoff
- confidence: sure

## A fade ending exactly at an arc's natural end reports played false
- where: src/engine/marks/arcs.ts:175 (retireArc)
- scenario: Cue an arc with a 100 ms hold and a 100 ms exit. At 150, fade it over 50 ms and sync to 200 or later. The fade completion is visited before arc settlement. Since both endpoints are 200, retireArc skips play(true), and retirement resolves played false even though the full exit ran.
- evidence: read
- severity: medium
- size: line
- cause: strict comparison at the natural end
- confidence: sure

## Retiming an owner leaves the indexed marks of its retired children stale
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: With history, cue a plain owner holding two finite children and let the shorter one retire while the longer one keeps the owner alive. Warm marks, then change the owner's rate. The retired child is still in gone and startOf and insideOf read the owner's current clock, but the invalidation walks only children still held by the owner. A fresh visit computes changed timestamps for the retired child while the index keeps the old entries.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: clock invalidation misses retired descendants still held by history
- confidence: likely

## A finite voice predicts a fully-in mark after its natural fade starts
- where: src/engine/marks/marks.ts:102 (inOf)
- scenario: Cue a 100 ms one-pass voice with fade.in of 300 and no freeze or scheduled fade. Before its first pass ends, marks reports in at start plus 300. The natural fade begins at start plus 100, so the voice never becomes fully in and the prediction disappears as soon as the natural fade is visited.
- evidence: read
- severity: medium
- size: function
- cause: cutoff omits natural pass exhaustion
- confidence: sure

## A freeze on the opposite edge makes a late scheduled fade suppress the natural fade
- where: src/engine/marks/marks.ts:97 (outrunsFade)
- scenario: Cue a 100 ms forward voice with freeze 'before', then schedule a zero-duration fade for 200. If a frame crosses both times, the due fade wins because outrunsFade sees freezesBefore and returns false. With a frame at 100, the voice instead leaves then at its unheld trailing edge. Ahead of either frame its out and end marks also report 200.
- evidence: read
- severity: medium
- size: function
- cause: tests both freeze edges instead of the direction of exhaustion
- confidence: sure

## Score membership accumulates after short-lived scored children are forgotten
- where: src/engine/marks/scored.ts:35 (hold)
- scenario: Without history, repeatedly cue and finish arcs whose active child has a new score per arc. Final children retire with their arc and the departed index skips children whose owner is done. The mix no longer has any voice or departed record on each score, but both scored.held and the transport's holder map keep it indefinitely unless each obsolete score happens to be queried or the whole mix drops.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/gone/gone.ts
- size: design
- cause: membership has no cleanup on final reference removal
- confidence: sure

## A zero-duration fade scheduled after an arc ends can delay its retirement
- where: src/engine/marks/arcs.ts:130 (settleArcs)
- scenario: Start an arc that naturally ends at 200, and while it runs schedule a fade for 250 with over 0. If the next sync lands at 300, the voice visit begins the scheduled fade and immediately retires the owner at 250 before settleArcs checks its natural end. A sync at 200 would have retired the same arc as played at 200.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/fade.ts
- size: function
- cause: immediate scheduled fade bypasses natural arc retirement
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 9 findings, files read: 6 -->
