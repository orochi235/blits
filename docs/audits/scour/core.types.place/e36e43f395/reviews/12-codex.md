## A kind can return an arc-only duration for an ordinary cue
- where: src/types/show.ts:157 (KindVoice)
- scenario: A kind returns a finite patch with `duration: 500` and a show uses that kind as an ordinary cue. The kind and show typecheck, but `voicesOf` throws because duration is accepted only for arc pieces. A factory that uses duration for arc pieces has no matching result constraint for ordinary cues.
- evidence: read
- severity: low
- fix: src/show.ts
- size: design
- cause: one factory result type for two cue contexts
- confidence: sure

## Ticker.after promises callbacks on frames that intentionally skip them
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Add an inert mix, register an after callback, and acquire a hold for a host overlay. After the initial frame the hold keeps syncing the mix, but the recorded due time is Infinity and the ticker skips the callback until another wake. The callback is documented to run after every frame.
- evidence: read
- severity: medium
- fix: src/types/ticker.ts
- size: line
- cause: callback contract omits the grid draw condition
- confidence: sure

## An exact gridded trace returns the old value at a right endpoint on a grid boundary
- where: src/types/trace.ts:43 (Run)
- scenario: Trace 0 to 100 on a mix with grid 100 and a numeric tween that changes between 0 and 100. Probing at 100 reads the new grid cell, but the boundary list excludes 100 and stepRun appends the old value there while reporting exact: true.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-steps.ts
- size: line
- cause: right endpoint reuses the previous cell value
- confidence: sure

## A trace spanning a switch to or from a grid treats ungridded time as constant
- where: src/types/trace.ts:8 (TraceOptions.grid)
- scenario: Play a numeric tween on a mix with a grid, turn its grid off at 100 ms, and trace from 50 to 200 without a grid override. Because boundariesIn found a grid in the window, traceMix uses stepRun for the entire window. The tween still changes from 100 to 200, but the run holds it constant and reports exact: true.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/trace/trace.ts
- size: design
- cause: window-wide step planning for a piecewise grid
- confidence: sure

## Cancel can leave an outside-clock booking that has yet to play
- where: src/types/place.ts:249 (Booker.cancel)
- scenario: Book an announced mark at host time 100 and outside time 100. The next sync reads host time 110 with the outside clock only at 80, as when an audio context briefly suspends. With a late window of 50 the mark remains listed. Cancel while the outside clock still reads 80. Cancel reads that the booking is still ahead outside, but upcoming rejects it because its host timestamp is past, leaving the external event scheduled.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: cancellation requires both clocks to be before the booking
- confidence: sure

## A coarse mix grid can be rejected by an unused 5 ms trace grid
- where: src/types/trace.ts:8 (TraceOptions.grid)
- scenario: Trace a two-hour window on a mix with a 1 second grid and leave the trace grid unset. The mix grid puts about 7,200 boundaries in the window, but traceMix checks the 5 ms default first and throws for exceeding one million points on a grid this trace would never use.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: function
- cause: sampling budget checked before selecting the trace path
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/trace.ts

<!-- done: 6 findings, files read: 7 -->
