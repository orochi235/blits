## Arc pieces retain names reserved for show cues
- where: src/types/show.ts:36 (CueBase.name)
- scenario: Play an arc cue named "intro" with an enter kind that returns a voice named "intro". The arc and its enter voice both keep the name, so a host listing marks by cue name receives two voices' marks. The documented name reservation should strip the factory name from the enter voice, as playKind already does for ordinary kind voices.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: cue name reservation skips arc parts
- confidence: sure

## The custom animation frame timestamp is ignored when a clock is supplied
- where: src/types/ticker.ts:43 (TickerOptions.raf)
- scenario: A ticker test injects raf delivering a frame timestamp of 100 and adds now to let it sleep between grid boundaries. If now reads 104 when the frame is delivered, mix.sync and after receive 104. The raf contract says the mixes sync at the timestamp it hands over, and describes adding now for the between-frame reads.
- evidence: read
- severity: low
- fix:
- size: line
- cause: raf timestamp documentation omits now precedence
- confidence: sure

## The trace time limit omits both endpoints on the mix-grid path
- where: src/types/trace.ts:23 (TraceOptions.grid)
- scenario: Sync a mix with grid 5 at 0 and trace from 0 to 5,000,000 with its grid, without a trace grid override. The 999,999 interior boundaries pass the count and the two endpoints bring it to 1,000,001 distinct times. An ungridded trace with a 5 ms sample interval over the same window refuses that count, as the limit promises.
- evidence: read
- severity: low
- fix: src/engine/trace/trace-steps.ts
- size: line
- cause: grid boundary budget excludes the endpoints
- confidence: sure

## Files read
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 6 -->
