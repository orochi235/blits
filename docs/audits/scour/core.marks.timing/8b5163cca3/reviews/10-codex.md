## Timing dates pending cues on the old forward clock during reverse playback
- where: src/engine/marks/timing.ts:95 (work)
- scenario: On a transport with history and a tape, sync to 200 with a voice due to start at 300, set the transport rate to -1, and sync backward to 100. The pending voice has never started and the drive is moving away from 300. Timing reports a finite start and shows because it uses the old pace and offset. The same cue has no reachable start in marks and timing should report waiting. When the drive turns forward, the same conversion also misses the new arrival time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pace-only host timestamp conversion
- confidence: sure

## Timing reports a voice as showing when its entire pass is unreachable on a paused mix
- where: src/engine/marks/timing.ts:260 (work)
- scenario: Cue a 400 ms voice at mix time 0 with a seek of -100, sync at 0, and set the mix rate to 0. The voice started, but its first pass needs the mix to reach 100 and its last pass needs 500. Timing tests the interval before conversion and returns state shows with both endpoints at Infinity. The held clock reaches none of that interval, so it should have no shows interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: visibility tested before conversion to host time
- confidence: sure

## Default timing for unnamed subjects ignores their individual fades
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue an unnamed-subject 400 ms voice, probe one subject, then start a 50 ms fade of that subject at time 100. Ask for timing during the fade. With that only met subject explicit in subjects, shows.to is 150. The default is documented to cover met subjects, but returns 400 because the aggregate path never applies the subject's part cutoff.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: aggregate timing skips per-subject cutoffs
- confidence: sure

## An owner's own fade shortens its uncut play interval
- where: src/engine/marks/timing.ts:240 (work)
- scenario: Give an owner one 1000 ms child starting at 0 and schedule the owner to fade from 100 to 200. The owner's timing uses its own end mark for plays.to and returns 200. The fade should cut shows at 200 while the child's full 1000 ms supplies the owner's uncut plays. The uncut argument to markOf skips ancestor cuts but still observes the requested voice's own fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: faded end mark used as the uncut plays bound
- confidence: sure

## Timing reports a full play interval for a subject selection the voice never reaches
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms voice naming subject 1 and ask for timing with subjects [2]. The result correctly has no reached subjects and state never, but plays still spans 0 to 400 because the empty match list falls back to all the voice's passes. The requested subject plays no passes, so plays should use the zero-length interval used for other no-pass cases.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty subject match treated as an omitted selection
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
