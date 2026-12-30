## An arc queued before the first sync rejects an immediate replacement
- where: src/engine/marks/arc-cue.ts:98 (cueArc)
- scenario: In setup, cue a donor and then an arc with no start or anchor and a positive-duration enter using a fresh spring, the donor's tag in `replaces`, and the donor's subjects. Before the first sync, `mix.sampled` is NaN, so the arc rejects the enter as a future replacement. An ordinary replacement cue at the same point is eligible at the initial mix time of 0 (see `cueStart` and `make` in src/engine/voice/cue.ts).
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: initial unsampled clock treated as an unreachable cue time
- confidence: sure

## An exit on an open arc silently loses its replacement request
- where: src/engine/marks/arc-cue.ts:119 (cueArc)
- scenario: Cue an arc with `hold: 'open'`, an active part, and a positive-duration exit spring naming subjects and a donor tag in `replaces`. With an infinite hold the exit's start and end are both Infinity, so the code deletes the option as if the exit were empty. Releasing the arc later brings the exit in without taking over the donor. A finite hold putting the same exit in the future gets the explicit refusal that replacement must start at cue time.
- evidence: read
- severity: medium
- size: line
- cause: an unplaced exit is mistaken for a zero-length exit
- confidence: sure

## Timing reports the current mix rate for a voice that opens after a mix ramp
- where: src/engine/marks/course.ts:466 (paceAt)
- scenario: Sync at 0, ramp the mix from rate 1 to 2 over 100 ms, then cue a voice with a host start of 300. Ask for its timing while the ramp is still running. The voice will open after the ramp at rate 2, but `paceAt` uses the mix's current rate and current ramp flag, so the answer reports the lower rate and omits the pass duration. `Timing.rate` specifies the opening rate for a voice that has yet to start.
- evidence: read
- severity: medium
- size: function
- cause: live mix pace is read at the query time instead of the requested opening
- confidence: sure

## An arc cued past its end can still retire a replacement donor
- where: src/engine/marks/arc-cue.ts:119 (cueArc)
- scenario: While a tagged donor is playing, cue an arc with `hold: 100`, `seek: 200`, and a fresh active spring that replaces that donor. The active part has a nonempty scheduled segment, and its start of 0 is below the initial reading of 200, so the replacement is accepted and `cueParts` takes the donor out. The arc's end is already past and is clamped to its cue time, so the spring never has an interval in which to take over. The donor should keep playing.
- evidence: read
- severity: medium
- size: function
- cause: replacement eligibility tests the part's start and nominal length without testing the arc's end
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/course.ts
src/engine/marks/marked.ts

<!-- done: 4 findings, files read: 3 -->
