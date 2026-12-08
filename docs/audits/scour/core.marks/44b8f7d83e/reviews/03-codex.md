## A future arc with a replacing enter throws after cueing its owner
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: After syncing, cue an arc at a future timestamp with an enter that uses a fresh spring, explicit duration, subjects and replaces. Preflight treats any enter as starting immediately. The child cue sees the owner's clock before its start and rejects the replacement after the owner is already in the mix.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: preflight equates enter with immediate start
- confidence: sure

## An arc advertises its in mark even when it is cut during the enter
- where: src/engine/marks/arcs.ts:195 (arcMark)
- scenario: Cue an arc with a 200 ms enter, then schedule a zero-duration fade at 100. The arc lists end at 100 and in at 200, so another voice can anchor to an enter completion the arc never reaches.
- evidence: read
- severity: medium
- size: function
- cause: enter mark ignores the fade cutoff
- confidence: sure

## The last part advertises internal marks beyond its arc's end
- where: src/engine/marks/arcs.ts:164 (partEnd)
- scenario: Cue a 100 ms hold with one looping active part whose 300 ms patch places a mark at 200. Before the arc ends, the part advertises that mark at 200 because partEnd returns Infinity for the last part and the frozen child has no end of its own. The arc retires that child at 100, so the mark is unreachable.
- evidence: read
- severity: medium
- size: function
- cause: last part's cutoff ignores owner retirement
- confidence: sure

## Retiming an ordinary owner leaves cached child marks at their old times
- where: src/engine/marks/marked.ts:54 (MarkIndex.touch)
- scenario: Query marks for an owner waiting on a future announced mark and a child starting at local 0. Announce a later mark with the same name, then cue another anchored voice to run placement before the next sync. startAt moves and notes the pending owner, but touch only invalidates children for arcs. The indexed query can still list the child's original start while a full visit recomputes it from the moved owner.
- evidence: read
- severity: medium
- size: function
- cause: dependency invalidation walks only up ordinary owner chains
- confidence: sure

## A surviving mix lists announcements from a dropped mix
- where: src/engine/marks/listed.ts:12 (listed)
- scenario: On a shared transport, have mix A announce a named score mark for a future time, then drop A. Mix B still lists the announcement in that window, while the transport's marks omit it because A is no longer a member.
- evidence: read
- severity: medium
- size: function
- cause: per-mix listing omits the announcer membership check
- confidence: sure

## Score holder entries survive the last voice that could answer on them
- where: src/engine/marks/scored.ts:42 (hold)
- scenario: Keep a mix alive and repeatedly cue short-lived owners with children on distinct per-instance scores. After an owner and its children leave without history, the departed index skips or drops those children. No voice can answer on the child's score, but the mix and transport retain the score's holder entries until an anchor looks up that exact score. Memory grows with the number of completed instances.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts, src/engine/mix/move.ts
- size: design
- cause: holder eviction depends on a later query
- confidence: sure

## A forward voice with freeze before can skip its natural fade on a coarse sync
- where: src/engine/marks/marks.ts:97 (outrunsFade)
- scenario: Cue a 100 ms forward voice with freeze before and schedule a zero-duration fade at 300. A sync at 150 retires it at 100. A single sync from 0 to 350 begins the scheduled fade at 300 and retires it there. Its predicted out mark also says 300 even though that edge is not frozen.
- evidence: read
- severity: medium
- size: function
- cause: checks both freeze edges regardless of direction
- confidence: sure

## A scheduled instant fade after an arc ends can replace its natural end on a skipped frame
- where: src/engine/marks/arcs.ts:127 (settleArcs)
- scenario: Cue a finite arc ending at 100 and schedule a zero-duration fade at 300. A sync at 150 retires it at 100 with played true. A single sync from 0 to 350 visits the scheduled fade before settleArcs, and beginFade retires the arc at 300 with played false. The pre-sync end mark predicted 100.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/fade.ts
- size: function
- cause: instant fade bypasses natural arc retirement
- confidence: sure

## A short voice can advertise an in mark past its natural fade
- where: src/engine/marks/marks.ts:102 (inOf)
- scenario: Cue an unfrozen 100 ms patch with a 200 ms fade in and no explicit fade out. Before sync crosses 100, marks lists out and end at 100 and in at 200. A voice anchored to in can be placed at a time the target never reaches.
- evidence: read
- severity: medium
- size: function
- cause: fade-in prediction ignores the natural out
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 9 findings, files read: 6 -->

