## The linear easing eligibility check misses steep ramps between distinct f32 inputs
- where: src/gpu/strays.ts:77 (pointsStray)
- scenario: Use a linear easing that rises from 0 to 1 between 0.5 and 0.5000000596046448, with flat sections on either side, to cue a sharp but continuous transition. Both endpoints and their outputs pack exactly, so the segments pass the eligibility check. At progress 0.50000002 the CPU is about one-third of the way up the ramp, while the GPU progress rounds to 0.5 and gives 0. The GPU should leave the easing on the CPU when the continuous ramp differs by that much.
- evidence: read
- severity: medium
- size: function
- cause: comparisons use unrounded progress
- confidence: sure

## A long-lived runner retains twin checks for every transient runner it overlaps
- where: src/gpu/twins.ts:242 (checkOf)
- scenario: In development, leave a base shader running and repeatedly cue and remove newly constructed shader patches that write the same channel at the same time. Each distinct overlapping runner gives the base runner a fresh composite check keyed by numeric runner IDs. The base runner's map retains all those checks after the transient runners disappear and keeps growing, even if all comparisons agree.
- evidence: read
- severity: medium
- size: design
- cause: composite checks owned by only the oldest runner
- confidence: sure

## A paged GPU mix keeps every drop and refold of a registered subject in memory
- where: src/gpu/met.ts:90 (Met drop hook)
- scenario: With a history store, keep a spring voice alive and a reusable subject registered. Drop that subject, fold it again, and repeat across frames as it is reused. The drop journal keeps an entry for each drop, and each drop splits the voice's paged meeting range so the meeting journal also keeps growing. Paging old frames out should let these records leave memory and restore them when needed.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts, src/gpu/reads.ts, src/engine/history/unpage.ts
- size: design
- cause: GPU meeting and drop journals never page out
- confidence: sure

## Nearly equal angle role weights can flip the folded value across the half-turn cut
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Hold two degree-angle keys patches at 170 and -170 in one role, with respective weights 1 and 0.9999999. The three representative weight pairs agree, and these angles are not opposite, so the fold stays on the GPU. The CPU's mean wraps to just under +180, while the GPU rounds the interpolation to +180 and wraps it to -180. The angle fold adds these signed values to the channel, so a separate 30-degree contribution can expose an almost 360-degree difference.
- evidence: read
- severity: medium
- size: design
- cause: fixed weight samples miss the half-turn cut
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/met.ts
src/gpu/numbering.ts
src/gpu/reasons.ts
src/gpu/strays.ts
src/gpu/twins.ts
src/gpu/unread.ts

<!-- done: 4 findings, files read: 7 -->
