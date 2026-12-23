## The shared show factory type permits duration on ordinary cue results that play rejects
- where: src/types/show.ts:149 (KindVoice)
- scenario: Register a kind that returns `{ patch, duration: 250 }` for a named animation. The kind type accepts the result, and an arc piece can use it, but scheduling the same registered kind with an ordinary `{ kind: "animation" }` cue throws in `voicesOf`. The factory contract should tie the allowed result to whether the input is a piece or an ordinary cue.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: shared factory return type has no cue context
- confidence: sure

## A ticker's after callback skips held frames even after it syncs every mix
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Add an inert mix, hold the ticker, and register an after callback to paint. The first wake paints, then later held frames sync the mix but skip the callback because its cached due time is Infinity and nothing woke the loop. The documented per-frame callback should run on the frames that actually sync the mix.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: callback delivery gated on due times even during a hold
- confidence: sure

## A failed booker take can be called again when its item moves
- where: src/types/place.ts:216 (BookOptions.take)
- scenario: A take throws on a future mark, then the voice is retimed by more than 1 ms while the mark is still inside the booking window. The catch schedules the error for a microtask but leaves the entry eligible for normal retiming. The next sync deletes the old booking and calls take again, contrary to the explicit promise that a failed item is not taken again.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: failed takes retain the same state as successful upcoming takes
- confidence: sure

## An exact stepped trace can flatten an interval where the grid was off
- where: src/types/trace.ts:10 (TraceOptions.grid)
- scenario: Trace a linear animation across an interval where the mix grid is enabled partway through, omitting the trace's grid. The boundary collector skips from the ungridded interval to the grid-setting change, and returns a step plan because the later interval has a grid. The step runner treats the entire window as stepped and reports exact, even though the animation changes continuously before the setting change.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/engine/time/grid.ts
- size: function
- cause: any gridded interval selects the step representation for the entire window
- confidence: sure

## A stepped trace reports the previous cell's value at its closing boundary
- where: src/types/trace.ts:43 (Run)
- scenario: Use a 100 ms mix grid and a linear animation whose values at 0 and 100 differ. Ask for a trace from 0 to 100 with no trace grid. The boundary collector excludes 100 and the step runner appends 100 with the value held since 0. A project at 100 reads the next cell, so the trace's final point should give that cell's value even though the preceding stretch stays at the old value.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-steps.ts
- size: line
- cause: right endpoint is filled from the held value without sampling it
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/trace.ts

<!-- done: 5 findings, files read: 7 -->
