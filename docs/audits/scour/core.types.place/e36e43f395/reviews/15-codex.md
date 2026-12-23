## Kind factories can return an arc-only duration for ordinary cues
- where: src/types/show.ts:158 (KindVoice)
- scenario: Register a factory returning `{ patch, duration: 300 }` for an arc piece, then reuse that registered kind in an ordinary `{ kind: 'pulse', length: 300 }` cue. Both uses typecheck, but the ordinary cue throws in `voicesOf`. The kind registry and factory input should expose or account for the distinction so that an accepted kind can safely be used in its declared context.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: shared factory result admits an arc-only field
- confidence: sure

## KindInput describes a scheduling limit as the cue's actual duration
- where: src/types/show.ts:166 (KindInput)
- scenario: A cue starts at 100 with an explicitly anchored end at another cue's mark. The show specifies its end, but `lengthOf` passes undefined because the end is an anchor. Conversely a factory given 1000 for a cue that freezes after may receive a finite length even though the cue remains until the show stops. The factory needs the documented distinction between a numeric construction length and resolved playback duration.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: factory construction length documented as playback duration
- confidence: sure

## Ticker after callbacks skip held frames before a grid boundary
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Attach a mix on a 100 ms grid, call `hold()`, and register `after` to draw every frame. After the initial frame the ticker keeps syncing at intervening display frames, but the `drawn` condition suppresses the callback until a mix is due or wakes. The callback contract promises a call each frame after sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: draw gate omits active holds
- confidence: sure

## Hit documentation promises events on backward passes
- where: src/types/place.ts:161 (Hit)
- scenario: Cue a finite voice at rate -1 with a hit halfway through its pass and register a booker. The voice plays through the hit in reverse, but the booker only schedules forward crossings. The once-per-pass contract should state the direction requirement, as the owner hit contract already does.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: forward-only booking omitted from Hit contract
- confidence: sure

## Files read
src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/trace.ts
<!-- done: 4 findings, files read: 7 -->
