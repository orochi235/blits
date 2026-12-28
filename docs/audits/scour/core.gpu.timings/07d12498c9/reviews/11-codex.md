## An antipodal role can choose the opposite angle when its weights round to a tie
- where: src/gpu/facing.ts:43 (anglesPart)
- scenario: Two held keys in the same degree-angle role have values 0 and 180 and weights 0.5 and 0.50000001, as can occur at a crossfade midpoint. The f64 circular mean picks the heavier 180-degree side and the folded result is about +90. Both weights pack as 0.5, so the kernel takes its cancellation branch and gives -90. Eligibility tests an exact tie and two large imbalances, all of which agree, so it leaves this held pair on the GPU.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: fixed weight ratios miss ties introduced by weight packing
- confidence: sure

## The opposite-hue guard treats a preblended layer as transparent
- where: src/gpu/facing.ts:57 (huesPart)
- scenario: Use the full-coverage result of an ink(screen()) mix as a held stop in another ink(screen()) mix, and give a second member of its role a held OKLab color whose hue is just to one side of opposite. The first stop has a negative blend-mode tag in slot four. The actual role lerp converts that tag to its opaque OKLab layer before finding the short arc. The eligibility check feeds the tag straight to lchPair as coverage, borrows the other color's hue, and misses the antipodal ambiguity even when f32 erases which side of opposite the second color was on.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys-pack.ts
- size: function
- cause: layer tags interpreted as coverage during eligibility
- confidence: sure

## Twin warnings can blame a correct runner for another runner's error
- where: src/gpu/twins.ts:116 (compare)
- scenario: Cue two shader patches into the same sum channel, one returning 1 on both paths and the other returning 1 in JS and 2 in WGSL. Both contribute on two sampled frames. The final CPU sum is 2 and the GPU sum is 3. The twin check saves that one channel-wide mismatch for both runners and completes and warns for each, although the readback only establishes that the combined fold disagrees and the first runner agrees.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: aggregate fold compared and attributed per runner
- confidence: sure

## A frozen mix can suppress a persistent twin mismatch indefinitely
- where: src/gpu/twins.ts:178 (Twins.before)
- scenario: With the mix at rate 0, cue a shader that returns 9 on the GPU and 1 on the CPU and give it an input-driven weight. The first contributing fold records failedAt. Change the weight to another positive value and fold again at the same mix time. The output changes and still disagrees, but the check declines this and every later fold at that time, so the two-strike diagnostic never reports it.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: retry keyed only by mix time
- confidence: sure

## The final staggered voice's GPU timing buffers can survive its retirement
- where: src/gpu/timings.ts:306 (Timings.pruneSent)
- scenario: Register 40,000 subjects and play one finite named stagger with a few repeating delays, so its level codes get their own GPU buffer. After the voice ends, keep the mix and subject registration alive and continue reading the channel. With no eligible channels, dispatch returns before placing timings, and no new cue stages codes. The retired voice's buffer remains in sent and its timing block remains in by until another qualifying cue or fold, a registration change, or close.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: retirement cleanup tied to successful timing placement or staging
- confidence: sure

## An exactly packed Bézier can still go past tolerance where progress rounds at a flat point
- where: src/gpu/strays.ts:19 (bezierStrays)
- scenario: Ease a 1000 ms keys segment from 0 to 1 with `{ bezier: [1, 0, 0, 1] }` and read it at 500.00002 ms, a normal sub-frame timestamp. Near the midpoint x(t) is 0.5 + 4(t - 0.5)^3, so CPU progress 0.50000002 gives an eased value about 0.502565. The GPU's f32 progress is 0.5 and the shader returns 0.5. This continuous curve exceeds the twin tolerance, but the guard exits as soon as it finds all four controls pack exactly and never checks the effect of rounding progress.
- evidence: read
- severity: medium
- fix: src/gpu/runner.ts
- size: function
- cause: eligibility compares control rounding without rounding the curve argument
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/levels.ts
src/gpu/origins.ts
src/gpu/strays.ts
src/gpu/timings.ts
src/gpu/twins.ts

<!-- done: 6 findings, files read: 6 -->
