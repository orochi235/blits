## A steep linear ramp can pass eligibility even when f32 progress changes its output
- where: src/gpu/strays.ts:77 (pointsStray)
- scenario: Ease a 1,000 ms keys segment from 0 to 1 using linear points with outputs 0, 0, 1, 1 at inputs 0, 0.5, 0.5 + 2^-20, 1. All corners pack exactly, so eligibility accepts it. At progress 0.5 + 2^-26 the kernel sees 0.5 and returns 0, while the CPU returns 1/64. This is a nonzero ramp, and its error exceeds the required linear-segment tolerance.
- evidence: read
- severity: low
- size: function
- cause: segment endpoint comparison ignores progress quantization
- confidence: sure

## Twin checks retain a separate entry for every temporary runner combination
- where: src/gpu/twins.ts:257 (Twins.evidence)
- scenario: Keep a shader voice running at half weight and repeatedly cue and drop newly constructed shader patches that write the same channel at half weight. Each overlap adds a new check to the permanent runner's map when it has the earliest ID. Dropping the second runner lets its weak key go, but its combination survives as a string key on the permanent runner. An indefinitely running mix retains entries proportional to all such overlaps, including checks that never complete.
- evidence: read
- severity: medium
- size: design
- cause: combination cache uses strong string keys on a long-lived runner
- confidence: sure

## Held angles can flip at the half-turn cut between the weights checked for eligibility
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Put two held keys voices at 170° and −165° in the same role of a degree angle channel, then weigh them 0.60000001 and 0.4. Their CPU mean is just below 180°, while the GPU's interpolated value rounds to 180° and folds from −180°. The three tested weight ratios all land away from the cut, so the channel stays on the GPU.
- evidence: read
- severity: medium
- size: design
- cause: fixed weight samples miss a discontinuity in the wrapped result
- confidence: sure

## An agreeing shader parameter binding suppresses checks for other bindings
- where: src/gpu/twins.ts:257 (Twins.evidence)
- scenario: Define a shader with parameter `amount` whose WGSL always writes 0 but whose JS returns `amount`. Cue a `.with({ amount: 0 })` patch by itself at full weight and let its twin check agree. Fade it out and cue `.with({ amount: 1 })` alone. Both bindings share the descriptor's runner object, so the first completed check makes every fold of the second skip the comparison despite a persistent difference.
- evidence: read
- severity: medium
- size: design
- cause: completion keyed by shared runner instead of parameter binding
- confidence: sure

## A color held just below the gray cutoff can borrow a different hue on the GPU
- where: src/gpu/facing.ts:78 (huesPart)
- scenario: Hold the OKLab colors [0.65, 0.000099999999, 0, 1] and [0.65, 0, 0.1, 1] at equal weight in two keys voices in the same role of an `ink(screen())` channel. The CPU treats the first as gray and uses the second color's hue for both. The first chroma packs to the same f32 value as the gray cutoff, so the kernel treats it as chromatic and interpolates between the two hues. Eligibility sees a zero hue difference after the CPU borrows the hue and lets the channel fold on the GPU.
- evidence: read
- severity: low
- size: function
- cause: facing classification uses only the f64 gray cutoff
- confidence: sure

## Paged history retains every GPU drop of a registered subject in memory
- where: src/gpu/met.ts:92 (Met.drop hook)
- scenario: Keep one subject registered under a looping shader voice in a GPU mix with a history store, repeatedly dropping it and folding it again on successive syncs. The history window pages old frames out, but oldestFrame returns 0 in paged mode, so keep never removes positive-sequence drop entries. The array for that one subject grows for the life of the mix. The decisions document specifies paging GPU drop timing under its own stream.
- evidence: read
- severity: medium
- size: design
- cause: drop journal has no paging path or retention bound
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/met.ts
src/gpu/numbering.ts
src/gpu/reasons.ts
src/gpu/strays.ts
src/gpu/twins.ts
src/gpu/unread.ts

<!-- done: 6 findings, files read: 7 -->
