## Dropping a mix can make an unreachable mark appear in its frozen mark list
- where: src/engine/marks/stamp.ts:19 (reachOf)
- scenario: With taped history reaching back to mix time 0, sync to 20 and cue a mark for mix time 40. Set the transport rate to -1, then ramp it to +1 over 200 ms without advancing the clock. The ramp would reach 0 on its downward leg, so the live list omits the mark at 40. Drop the mix immediately and query the same host window. The stopped copy projects the ramp through its turn and lists the mark, although dropping the mix is supposed to preserve the marks it could read just before the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: stopped clock loses the reverse drive's history floor
- confidence: sure

## A reversing ramp forgets marks it passed on its forward leg
- where: src/engine/marks/stamp.ts:16 (reachOf)
- scenario: Cue a long voice with an internal mark at mix time 115. With taped history and a transport at rate 1, sync to 100 and ramp to -1 over 200 ms. Sync at host time 200, when the ramp reaches mix time 150. Sync again at host time 295, when it has run back below 115. The voice still knows the mark, but `marks` omits it because the drive cannot reach it again and the computed played limit is only the larger of the current reading and the drive's starting reading of 100. The mark was already played on the way to 150 and should remain listed.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: the drive's played limit omits its forward peak
- confidence: sure

## Timing suppresses pass length after an owner's easing window
- where: src/engine/marks/course.ts:457 (paceAt)
- scenario: Give an owner a remap with window [0, 400], length 400 and curve 'ease-in'. Cue its child at local time 500 for a single 100 ms pass, with both clocks running at rate 1. The entire child pass lies in the remap's straight extension, so `timing` correctly reports rate 1 but returns an undefined pass length instead of 100 ms.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the presence of an easing curve is treated as a bend outside its window
- confidence: sure

## Timing reads the forward slope of an owner's remap during reverse playback
- where: src/engine/marks/course.ts:458 (paceAt)
- scenario: With taped history, give an owner a remap of length 100 and window [0, 100] with easing `{ linear: [0, 0.25, 1] }`. Keep a child playing through the midpoint. Sync to mix time 50 and set the transport rate to -1. `timing(child).rate` uses the slope above the corner and reports -1.5, although reverse playback goes into the slope below the corner at -0.5.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: remap slope direction ignores the transport's reverse drive
- confidence: sure

## The debugger moves an announcement after a reversing ramp has played it
- where: src/engine/marks/within.ts:48 (marksWithin)
- scenario: In a taped mix at rate 1, sync to host and mix time 100, announce a mark for host time 115, and ramp to -1 over 200 ms. The debugger initially plots the mark near mix time 114. Sync at host time 200, then at 295, when the clock has turned and run back below that mark. The moved offset makes the announcement look ahead again. Because 115 is after the drive's starting host time of 100, the debugger treats the announcement as unplayed and projects it onto the descending leg instead of keeping it where the forward leg passed it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: the announcement check treats only pre-drive host times as already played
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 5 findings, files read: 5 -->
