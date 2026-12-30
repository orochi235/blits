## Timing returns inverted host intervals after a reverse sync crosses a voice's end
- where: src/engine/marks/timing.ts:301 (work)
- scenario: With a 1× taped mix, cue a 100 ms voice at mix time 100, sync through mix time 300, then run at −1× until host time 450 restores mix time 150. The voice is live again. Timing stamps the start using the moved offset (100 + 300 = 400) and the end using its earlier played timestamp (200). It returns a stretch from 400 to 200 for the passes and their showing. Timing stretches are documented to run from first to last in host time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: host stamps are applied after finding extrema in mix time
- confidence: sure

## The debugger plots an announcement made now during a reversing ramp at an earlier mix time
- where: src/engine/marks/within.ts:39 (marksWithin)
- scenario: Sync a taped mix at host and mix time 100 while running at 1×, ramp to −1× over 200 ms, and sync at host time 200. The mix is at 150. Call `announce('now')` and query the debugger for mix times 149 to 151. The announcement is dated at host time 200, but its recorded pace position of 150 is treated as 50 ms into the drive, which reads 137.5. The mark should appear at 150.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the announcement's pace position is used as elapsed wall time on the drive
- confidence: sure

## Timing reports the current mix rate for a voice that opens after the mix ramp
- where: src/engine/marks/timing.ts:104 (work)
- scenario: Sync at 0 at 1×, ramp the mix to 2× over 100 host ms, and cue a 100 ms voice with host start 300. Ask for timing before the next sync. The start is after the ramp, where the documented opening rate is 2 and the pass lasts 50 host ms. Timing reports rate 1 and an undefined pass because it samples the mix rate and ramp at the query time.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: the opening-time sample is applied to voice and owner clocks alone
- confidence: sure

## A cue made while rewinding is listed as having started before it was cued
- where: src/engine/marks/stamp.ts:41 (stampOf)
- scenario: Sync a taped 1× mix through host time 300, then run backward at −1× to host time 500 and mix time 100. Cue a new voice with host start 550, which places its pending start at mix time 150 using the current offset of 400. Read `marks(150, 150)` before another sync. The new voice's start is listed at host time 150 because the mix read that time on its original forward run. The voice did not exist then and the current drive is moving away from its start, so that mark has no timestamp yet.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/engine/marks/within.ts, src/engine/marks/timing.ts
- size: design
- cause: the fallback tests whether the mix reached a time without testing whether the voice reached its mark
- confidence: likely

## Files read

src/engine/marks/listed.ts
src/engine/marks/stamp.ts
src/engine/marks/timing.ts
src/engine/marks/within.ts

<!-- done: 4 findings, files read: 4 -->
