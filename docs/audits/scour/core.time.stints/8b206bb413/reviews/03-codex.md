## Instant spill delays a jump the custom fit already placed at the current time
- where: src/engine/time/fit.ts:369 (settle)
- scenario: In a 500 ms span with instant spill, cue a required 600 ms child and a weak 100 ms child with earliest: 400. A custom fit skips the weak child and sets its jump to 'now'. The required child still makes the layout fail, so settle replaces the weak child's jump with 'floor'. Its final frame waits until 400 ms even though the fit could honor the immediate jump and still spill the remaining overrun.
- evidence: read
- severity: medium
- size: line
- cause: spill overwrites jump policies for children already skipped
- confidence: sure

## Conclude moves a newly cued child's past earliest time to the current frame
- where: src/engine/time/fit.ts:158 (layout)
- scenario: At span time 300 in a 1000 ms span with fit: conclude(), cue a patch with earliest: 200. The fit receives a floor of -100 because the documented earliest behavior places a new cue at its past floor. The jump branch records its start at 300, so the child's start mark is 100 ms later than its own floor and the time conclude promises.
- evidence: read
- severity: low
- size: line
- cause: floor jumps clamp past floors to zero
- confidence: sure

## Fitting a large batch can exceed the JavaScript argument limit
- where: src/engine/time/fit.ts:204 (rescale)
- scenario: In a together span with a 50 ms budget, cue a data-driven blend of 150,000 instances of a 100 ms patch with faster: 2. The batch reaches the span as one array, and rescale spreads all 150,000 hints into Math.max, which exceeds the argument limit on V8. The batch fits at 2×. The same spread in the slowdown branch can throw for a large batch that already fits.
- evidence: read
- severity: low
- size: function
- cause: unbounded claim arrays spread into function arguments
- confidence: sure

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 3 findings, files read: 5 -->
