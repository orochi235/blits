## Ticker after callbacks skip frames that a hold keeps running
- where: src/types/ticker.ts:64 (Ticker.after)
- scenario: Add a mix that returns its next grid boundary well after the current frame, register an after callback, and hold the ticker. The ticker calls sync on subsequent frames but skips after until the boundary, even though after promises a callback on each frame. The same happens when the held mix goes inert.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: after dispatch ignores holds when deciding whether a frame drew
- confidence: sure

## Trace rejects long windows on a coarse mix grid before checking that grid
- where: src/types/trace.ts:11 (TraceOptions.grid)
- scenario: Trace a two-hour window on a mix with a 100 ms grid and omit the trace grid. The mix grid calls for about 72,001 samples, but trace throws based on 1,440,001 samples from the unused 5 ms fallback. The documented mix-grid path should accept the window.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: line
- cause: point limit checked against fallback before selecting the effective grid
- confidence: sure

## Outline omits the generated roles of blend members
- where: src/types/outline.ts:52 (OutlineVoice.role)
- scenario: Cue two blends with ordinary unnamed roles and call describe. Each blend has a distinct generated role used by the fold, but all four members report role undefined because outlineOf reads spec.role. A tool following the outline contract cannot identify which members share a role.
- evidence: read
- severity: medium
- fix: src/engine/mix/describe.ts
- size: design
- cause: the outline reads the declared role instead of the effective blend role
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/trace.ts

<!-- done: 3 findings, files read: 7 -->
