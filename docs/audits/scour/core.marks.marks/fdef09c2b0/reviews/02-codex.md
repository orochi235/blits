## A delayed arc can throw while cueing an enter replacement and leave a partial arc
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: At mix time 0, cue an arc with start 100 and an enter layer that names subjects and replaces a tag using a fresh spring and explicit duration. The preflight treats every enter as starting at the cue. The real child cue sees its owner has yet to start and rejects the replacement after the arc owner was added. With another valid enter layer before it, that layer is left behind too. A rejected arc should leave neither its owner nor its layers behind.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: preflight assumes enter always starts immediately
- confidence: sure

## Fading during enter can switch to active while the fade is still running
- where: src/engine/marks/arcs.ts:52 (heldOf)
- scenario: Cue a 100 ms enter and a different active visual with an open hold, then start a 200 ms fade at time 50. At time 150 the active visual contributes during the fade because the enter-to-active boundary remains at 100. The part playing when the fade started should play through the fade as documented by heldOf.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: extending hold preserves the enter-to-active boundary
- confidence: sure

## Arc parts omit known end marks until after they are retired
- where: src/engine/marks/marks.ts:77 (markOf)
- scenario: Cue a named 100 ms enter followed by a 300 ms active with no blend. Before time 100, marks omits the enter child's end because it freezes, although settleArcs is already set to retire it at 100 when history is off. An anchor or booker targeting that end cannot get its known time in advance.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: ordinary end calculation ignores scheduled arc retirement
- confidence: sure

## A fade ending exactly at the arc's natural end reports played false
- where: src/engine/marks/arcs.ts:175 (retireArc)
- scenario: Cue an arc with hold 100 and exit 100, then fade it at time 150 over 50 ms and sync to 200. The fade path calls retireArc with at equal to the natural end, bypassing play(true), although the exit clock finished. Without the fade, the same natural end reports played true.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict comparison excludes a tie at natural completion
- confidence: sure

## Retiming a live owner leaves its retired children's indexed marks stale
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: With history, give an owner one child starting at local time 20 and another long-running child. At time 50 explicitly fade the first child out with zero duration, then sync and query marks to build the index. At time 100 change the owner's rate from 1 to 2. The retired child's start still maps through that owner, so a fresh visit now computes 60 while the index serves 20. The owner change visits only children still held.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: invalidation follows live ownership but indexed dependencies outlive it
- confidence: sure

## An instant fade scheduled beyond the arc's natural end can change its completion time
- where: src/engine/marks/marks.ts:97 (outrunsFade)
- scenario: An arc naturally ends at 200. Schedule a fade at 300 over zero and sync directly from 100 to 350. The fade gate compares 300 to the arc owner's durationless synthetic patch and allows the fade, which retires it at 300 before settleArcs can settle it at 200. Syncing at 250 first retires it at 200 and reports played true.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: fade gate tests owner patch duration instead of arc lifetime
- confidence: sure

## An arc advertises an in mark after it has faded away
- where: src/engine/marks/arcs.ts:197 (arcMark)
- scenario: With history, give an arc a 200 ms enter and fade it out instantly at 50. The arc's end is 50, yet marks still reports in at 200 and an anchor can follow it. The arc never reached the end of its enter or became fully in.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in mark ignores fade cutoff and retirement
- confidence: sure

## A surviving mix lists named announcements from a dropped mix
- where: src/engine/marks/listed.ts:12 (listed)
- scenario: On a transport with two mixes, announce a named-score mark in the future from the first mix and drop it. The surviving mix's marks still returns that announcement because it has a score. The transport's marks omits that same announcement because its mix left. The per-mix listing should honor the announcement's removal too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: per-mix announcement filter ignores transport membership
- confidence: sure

## A rate change during an exit fade can bring the active part back
- where: src/engine/marks/arcs.ts:44 (cutsHold)
- scenario: With hold 100 and exit 200, start a fade at 150 during the exit. At 160 set the arc rate to 10. Inverting the new clock places local time 100 at mix time 154, so cutsHold reclassifies the fade at 150 as having started in the hold. The exit is silenced and active comes back even though the fade actually began in the exit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recomputes a historical fade decision using the current clock
- confidence: sure

## The final arc part can advertise marks after the arc is gone
- where: src/engine/marks/arcs.ts:164 (partEnd)
- scenario: Cue an arc with only a 500 ms active patch, hold 100, loop false, and a custom mark at 300. Before playback, marks advertises the child's custom mark at 300 and its coast at 500 even though the arc will retire it at 100. The final part's cutoff is the arc's end and both marks should be absent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: final-part cutoff is treated as infinite
- confidence: sure

## A fade reversed before full weight leaves the in mark at its original time
- where: src/engine/marks/marks.ts:102 (inOf)
- scenario: Start a long-running voice at 0 with a 100 ms fade in. Fade it at 30 over 100 ms, then rise at 50. Its envelope pauses the fade-in climb for 20 ms and cannot be fully in at 100, but marks reports in at 100 again as soon as rise clears the out ramp. A mark reporting full weight should account for the recorded stall.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in mark ignores fade-in stalls
- confidence: sure

## A nested voice running forward through two reversals gets the wrong custom mark time
- where: src/engine/marks/marks.ts:141 (insideOf)
- scenario: Run an owner backward from local time 200 and a child backward from its own elapsed time 100 with a start at owner time 200. As the owner's time goes down, the child's elapsed time goes up and reaches a custom mark at 150 after 50 ms. insideOf accepts the two reversals as forward, but timeAt inverts the child with the forward-only timeWith and answers Infinity for 150, dropping the mark.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts
- size: function
- cause: direction check and clock inversion disagree
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts

<!-- done: 12 findings, files read: 5 -->
