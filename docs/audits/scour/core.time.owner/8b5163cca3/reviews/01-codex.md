## A held member grid can make a recorded transport grid throw during replay
- where: src/engine/time/grid-set.ts:54 (setGrid)
- scenario: On a taped shared transport with an ungridded member, record a transport grid of 40 ms. Seek to before that write and set the member grid to 20 ms, which is allowed and held over the tape. Play across the recorded write. Its conflict check sees the held member grid and throws, although both writes succeeded and the held write is supposed to preserve playback of the tape.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay validates recorded settings against host overrides
- confidence: sure

## Committing a held grid can discard its cell origin
- where: src/engine/time/grid-set.ts:72 (setGrid)
- scenario: With an initial 100 ms grid, record a switch to 50 ms at time 500, seek back to 200, and set 50 ms at time 225. The held grid counts from 225 while playing the tape. When it commits after the recorded 50 ms write, releasing it exposes the same interval with origin 500. The setter returns early, so sampling jumps to a different alignment instead of retaining the held cells.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: interval-only equality check drops the explicit origin
- confidence: sure

## Next-frame scheduling misses grid changes before the next cell
- where: src/engine/time/grid.ts:172 (nextBoundary)
- scenario: With history and 100 ms cells, disable the grid at mix time 150 and sync to 175. Ask next for the retained host timestamp corresponding to mix time 125. At unit speed the next sample change is at 150, when the grid turns off. The answer extrapolates the old grid to 200.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: next boundary ignores upcoming grid marks
- confidence: sure

## The next-frame query looks toward larger mix times during reverse playback
- where: src/engine/time/grid-set.ts:106 (nextFrameAt)
- scenario: Run a taped mix with a 100 ms grid backward at rate -1 from mix time 250. Ask next at the current wall time. The sample will change from 200 to 100 as the drive crosses below 200, but the query asks when the reverse drive will reach 300 and answers Infinity. A ticker can sleep while the mix should keep changing.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/time/transport/transport.ts
- size: design
- cause: boundary search assumes increasing mix time
- confidence: sure

## A grid transition makes a trace hold values across ungridded time
- where: src/engine/time/grid.ts:193 (boundariesIn)
- scenario: Trace a linear voice from 0 to 300 with a 100 ms mix grid disabled at time 150. The returned boundary list contains 100 and 150, so trace uses the exact step path for the whole window. It shows the value at 150 all the way to 300, even though the voice runs continuously once the grid is off.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/engine/trace/trace-steps.ts
- size: design
- cause: boundary list cannot represent continuously sampled stretches
- confidence: sure

## A historical span refit can read a child clock written after the refit time
- where: src/engine/time/span-clock.ts:59 (readingAt)
- scenario: Nest a span inside an owner, turn the outer owner backward and change the span rate while it runs back. Then backdate a span child's fade to before that rate write, as in the historical refit test. The held rate stint applies from minus infinity in owner-local time, and the historical lookup uses no mix-time cutoff. The refit computes the span's budget using a clock written after the fade time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: historical stint selection omits the write-time cutoff
- confidence: sure

## Pending children can be counted as unreachable on a remap plateau where they can start
- where: src/engine/time/owner.ts:112 (plays)
- scenario: Run an owner backward through a flat segment of a stepped remap and cue a pending child at the local time shown on that plateau. The start check allows equality because the clock presented to the child is stationary. During the same state plays reports that the child can never start because it checks the owner's unremapped direction. Owner liveness can therefore depend on whether the child has been visited yet.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inconsistent direction checks for pending children
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 7 findings, files read: 4 -->
