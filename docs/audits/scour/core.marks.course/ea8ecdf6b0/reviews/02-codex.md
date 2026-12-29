## A replacing arc enter is refused before the first sync
- where: src/engine/marks/arc-cue.ts:94 (cueArc)
- scenario: Before the first sync, cue a tagged glide, then cue an immediate arc whose 100 ms enter is a fresh spring on the same named subject with replaces set to the glide's tag. The normal voice cue treats the first mix time as 0 and supports this takeover, as exercised in test/engine/voice/replaces.test.ts. Arc preflight instead computes elapsed from the unsampled mix time and rejects the enter as delayed.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: preflight does not share the cue's first-frame time normalization
- confidence: sure

## A seek into the active part lets an already skipped enter replace a live donor
- where: src/engine/marks/arc-cue.ts:119 (cueArc)
- scenario: Sync a tagged glide on one subject, then cue an arc with seek 150, a 100 ms enter spring that replaces the glide, a 200 ms active part on another subject, and the default zero blend. The enter has already finished at the arc's starting position, but playsPart only tests whether it has nonzero length and the elapsed check only tests its start. The batch takes the subject out of the glide even though the replacing enter never contributes. The glide should keep playing.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: replacement checks the part's start but ignores its expired end
- confidence: sure

## A pending voice's timing uses the mix rate at query time instead of at its opening
- where: src/engine/marks/course.ts:466 (paceAt)
- scenario: Start a unit-rate mix, ramp its rate to 2 over 100 ms, and cue a 100 ms patch pinned to host time 300. Ask for timing while the mix is still at the start of the ramp. The voice's opening is after the ramp and its rate there is 2, so its pass takes 50 host ms. paceAt reads the mix's current rate and considers the mix bent because it is currently ramping, so timing reports rate 1 and an undefined pass.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: mix pace lookup ignores the time of the opening
- confidence: sure

## An open arc silently discards replaces on an exit that can later play
- where: src/engine/marks/arc-cue.ts:119 (cueArc)
- scenario: Cue a 200 ms active part followed by a duration-limited exit spring with named subjects and replaces. With a 200 ms numeric hold, the future replacement is refused as documented. With hold: 'open', the same exit is accepted because its initial bounds are both Infinity and preflight deletes replaces. Release the arc and the exit plays with that option erased. A delayed replacement should be refused consistently at cue time.
- evidence: read
- severity: low
- fix: src/engine/marks/arcs.ts
- size: function
- cause: an exit awaiting release is treated as a permanently empty part
- confidence: sure

## A layered cue's custom mark can place another voice but is absent from its listed marks
- where: src/engine/marks/marked.ts:312 (entriesOf)
- scenario: Use the layered intro from test/values/motion/show.test.ts. Its first layer, fill, defines beat at voice time 30 and plays at half speed. An anchor with of: 'intro' and mark: 'beat' places another cue at host time 60. Query marks over that time and the named intro boundary has no beat entry, although the plan knows its time. Only individual layers list beat. A caller inspecting the listed marks of intro should see the same beat its anchor resolves.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts, src/engine/marks/marks.ts
- size: function
- cause: listing takes mark names only from the boundary's own empty spec
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/course.ts
src/engine/marks/marked.ts

<!-- done: 5 findings, files read: 3 -->
