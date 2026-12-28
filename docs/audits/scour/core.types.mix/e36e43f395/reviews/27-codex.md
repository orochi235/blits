## The ungridded pause contract for next() promises a wake time it never returns
- where: src/types/mix.ts:418 (Mix.next)
- scenario: Sync a mix made without a grid, set its rate to 0, and call next() with a host timestamp. A driver following the documented Infinity result expects to sleep, but nextStepAt in src/engine/time/grid-set.ts returns the supplied timestamp before checking whether the clock is moving. Document the ungridded result explicitly so a driver does not use it as a pause test.
- evidence: read
- severity: low
- fix:
- size: line
- cause: paused-clock guarantee includes the ungridded path
- confidence: sure

## Role tags do not put blend members into the tagged role
- where: src/types/mix.ts:50 (MixOptions.roles)
- scenario: Declare roles: ['lighting'], cue a regular voice tagged 'lighting', then blend two patches tagged 'lighting'. The option says voices carrying the tag fold together as one role. The blend deliberately bypasses tag-to-role conversion, so probe(subject, undefined, { role: 'lighting' }) excludes both blend members even though voices('lighting') lists them. Document the exception where the option is declared.
- evidence: read
- severity: low
- fix:
- size: line
- cause: role-tag documentation omits the blend exception
- confidence: sure

## An around selector gives a blend an implicit bound
- where: src/types/mix.ts:230 (BlendSpec)
- scenario: Plot subjects inside and outside a ball, then blend two constant patches with mix.around(ball) as the selector. Outside the ball the selector returns zero, which should select the first alternative in an unbounded blend. Mixer.blend installs the selector as each member's weight, and confine in src/engine/mix/signals/bound.ts sees that raw around signal and bounds every member to the ball, so outside subjects can get the rest pose instead.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: function
- cause: implicit bounds treat a blend selector as a member's weight
- confidence: sure

## A zero-duration arc exit can cut short a fade that should skip it
- where: src/types/arc.ts:70 (ArcSpec.exit)
- scenario: Cue an arc with a 100 ms active hold, blend: 40, and an exit voice with duration: 0. At mix time 90, fade the arc over 100 ms. The exit has an empty segment, so rampOf in src/engine/marks/arcs.ts gives it zero weight throughout. Yet shownPart classifies time 90 as already blending into that exit. The arc retains its natural end at 100 and retires there, cutting a fade that should carry the active pose through to 190 under the documented rule for an exit that has yet to show.
- evidence: read
- severity: low
- fix: src/engine/marks/arcs.ts
- size: function
- cause: fade classification counts an empty exit as visible
- confidence: sure

## Files read
src/types/arc.ts
src/types/mix.ts

<!-- done: 4 findings, files read: 2 -->
