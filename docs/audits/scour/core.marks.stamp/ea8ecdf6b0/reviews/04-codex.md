## A dropped mix still lists voice marks that its stopped clock will never reach
- where: src/engine/marks/stamp.ts:39 (stampOf)
- scenario: On a transport with history, cue a 900 ms voice at time 0, sync to 100, and drop the mix. The stopped copy retains the rate-1 pace, and the voice retains its planned end at 900. A host-time query on the dropped mix still lists its end at 900, although its clock stopped at 100. The debugger's mix-time query explicitly removes that same unreachable mark. A copy stopped during a drive can likewise use the drive's unrealized future crossing.
- evidence: read
- severity: medium
- fix: src/engine/marks/within.ts
- size: function
- cause: mark stamping treats the stopped copy as a running clock
- confidence: sure

## Announced marks played during a reverse drive move on the debugger plot when the drive ends
- where: src/engine/marks/within.ts:39 (marksWithin)
- scenario: With a tape, announce a mark for host time 150 at mix time 0. Sync to 100 at rate 1, set rate to -1, and sync to 175. The mark played at mix time 50, so the debugger plots it at 50 using the drive. Set rate to 0 and sync again at host time 175. Ending the drive fills the host gap with a hold at mix time 25, and the debugger now reads host time 150 through that hold and moves the same played mark to 25.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts, src/engine/time/transport/announce.ts
- size: design
- cause: the played drive clock is discarded before an announcement's mix time is preserved
- confidence: likely

## Reversing the transport can put a timing stretch's end before its start
- where: src/engine/marks/timing.ts:303 (work)
- scenario: Cue a 400 ms voice at mix time 0 on a transport with a tape, sync through host time 500, then run backward at rate -1 to mix time 200 at host time 800. The restored voice's pass still runs from mix time 0 to 400. The start stamps to host time 600 by the moved offset, while the end stamps to its already-played host time 400 by the drive's original offset. Both plays and shows consequently report a stretch from 600 to 400. The dating rule permits that order for individual marks, but a Timing stretch promises an interval from the first host time to the last.
- evidence: read
- severity: medium
- size: function
- cause: endpoints of a stretch are selected in mix time and independently dated on different host timelines
- confidence: sure

## Files read
src/engine/marks/listed.ts
src/engine/marks/stamp.ts
src/engine/marks/timing.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 4 -->
