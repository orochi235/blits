## A backward remap cuts off nested playback at the first edge of a start plateau
- where: src/engine/marks/course.ts:243 (pastStart)
- scenario: Give an outer owner the plateau from test/timing.test.ts that maps its elapsed 100–300 to child time 100. Give its inner owner start 100 and seek 100, with a 400 ms child starting at 0. After syncing to 250, reverse the outer owner at rate -1. The outer owner's child clock still reads 100 through mix time 400, and the leaf is still inside its passes, but timing cuts its shown stretch at 250. On the backward stage, the inverse used for the upper bound picks elapsed 300, the edge that backward playback enters the plateau through. The owner remains at or past its start until it leaves the plateau at elapsed 100.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: first-reach inverse used for an inclusive end boundary
- confidence: sure

## A pending child misses its start on a backward remap plateau
- where: src/engine/marks/course.ts:330 (firstStart)
- scenario: Use the 100–300 plateau from test/engine/time/owner.test.ts with a backward owner opening at mix time 1000 with seek 250. Cue a child at local start 100 with a seek of 200 into a 400 ms pass. The engine can start it at mix time 1000 because the remapped child clock stands still at 100. Ahead of that frame, timing rejects equality because the owner's underlying stage has way -1. It reports no shown passes even though the child can show throughout the plateau.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: underlying stage direction substituted for remapped clock direction
- confidence: likely

## A fade scheduled after a frozen voice's passes extends its reported show time
- where: src/engine/marks/timing.ts:150 (work)
- scenario: Cue a 400 ms patch with freeze 'after' and schedule a fade at 700 over 100 ms. exitOf skips the frozen exit, so fadesOn accepts 700 as earlier than Infinity and the final extension takes shows.to from 400 to 800. The Timing.shows contract excludes fades that follow the last pass, including when a frame holds in the meantime.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: fade eligibility inferred from teardown instead of pass membership
- confidence: sure

## A loop override lets a child's reported show time overrun its span
- where: src/engine/marks/timing.ts:487 (cutAt)
- scenario: Put a 400 ms patch in a 500 ms span, as in the span fixture in test/timing.test.ts, and ask timing for the first child with loop 2. Its hypothetical passes extend to 800. The cut loop checks arcs, fades, and prior departure, but never checks the enclosing span's fitted end, so the reply can show the child to 800 even though the span still ends at 500. TimingOptions.loop keeps the existing fit.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: enclosing fit end omitted from show cutoff
- confidence: sure

## Changing the mix rate rewrites the reported pace of a completed voice
- where: src/engine/marks/course.ts:350 (paceAt)
- scenario: Let a 100 ms voice finish at mix rate 1, then set mix.rate to 2 and ask timing for its retained handle. work samples the voice and owner stages at the departure time, but paceAt multiplies them by the current mix rate. The completed voice is reported at rate 2 with a 50 ms pass even though it left at rate 1 with a 100 ms pass. A new mix ramp can likewise make the completed voice's pass undefined.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts, src/engine/marks/timing.ts
- size: function
- cause: historical voice pace combined with current transport controls
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
