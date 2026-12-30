## An owner drops an endless child before its scheduled return through the start
- where: src/engine/time/owner.ts:175 (behind)
- scenario: With history, cue a forward-playing endless child at owner time 100, then run the owner backward through 100 on a ramp that turns forward before the owner's own opening. When the child goes quiet at its start, the owner can release immediately if it has no other playing children. The child has a finite start and should return when the ramp brings it back through 100.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: finite span required even for a return through the start
- confidence: sure

## A seek in the cue frame can start a pending owner's fade partly complete
- where: src/engine/time/started.ts:51 (startedAt)
- scenario: At mix time 200, cue a nested owner with local start 300 and a 200 ms fade-in under a rate-1 owner, then cue its patch and seek the outer owner to 400 in the same frame. The nested owner was pending until the seek, but the matching cue and begin sequence numbers select firstUnder, which dates 300 at mix time 100 on the clock installed by the seek. Its children show with half the fade already applied. A pending owner's fade should begin at its first eligible opening, mix time 200 here.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/records/held.ts
- size: design
- cause: sequence equality used as evidence that the voice started at cue
- confidence: sure

## Cueing at an exact revisited reading restarts the fade on a running clock
- where: src/engine/time/started.ts:58 (startedAt)
- scenario: Run an owner through local time 100, reverse at 150 ms, run back to local 50, then go forward again. Cue a nested owner with local start 100 and a 500 ms fade-in exactly as the outer clock reaches 100 again, at mix time 300. It is already eligible and the clock is moving, but the equality check dates its fade at the cue. A cue a millisecond later inherits the original crossing at mix time 100. The cue-time exception is for a held reading.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equal clock readings treated as evidence of a hold
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/started.ts

<!-- done: 3 findings, files read: 3 -->
