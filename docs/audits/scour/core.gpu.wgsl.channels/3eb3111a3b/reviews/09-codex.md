## A large stagger loses whole passes of a short loop between seams
- where: src/gpu/wgsl/timing.ts:93 (blits_clock)
- scenario: Use the staggered phase/pass shader pattern in test/gpu/stagger.gpu.ts with a 0.125 ms endless period and named subjects delayed by 0 and 3,999,999.875 ms. At mix time 4,000,000.1875 ms the delayed subject is at 0.3125 ms, halfway through pass 2. The row is based at pass 32,000,001, so the correct relative pass is -31,999,999. The f32 quotient starts at -31,999,998 and subtracting one rounds to -32,000,000. The GPU reports pass 1, phase 1 instead of pass 2, phase 0.5. The delay spread is within the staged limit.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts, src/gpu/row-clock.ts
- size: design
- cause: relative pass arithmetic uses f32 integers
- confidence: sure

## A role can blend opposite angles 180 degrees apart when close weights pack to a tie
- where: src/gpu/wgsl/channels.ts:153 (blits_role_turn)
- scenario: Give two constant keys voices in the same angle role values 0° and 180° and weights 0.49999999 and 0.5 respectively. Such a pair can stay at these weights or pass through them during a handoff. The CPU sees the 180° member as heavier and chooses the arc through +90°. Both weights pack to 0.5, so the shader takes its equal-weight branch and chooses −90°. The keys eligibility check tests equal and distinctly unequal weights with the original weights still distinguishable. All three of those comparisons agree for these stops, so it stages this pair.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts, src/gpu/eligible.ts
- size: function
- cause: antipode eligibility does not account for rounding the member weights
- confidence: sure

## Folded color stops bypass the antipode protection for ink roles
- where: src/gpu/wgsl/channels.ts:335 (freeTravel)
- scenario: In an `ink(screen())` role, cue two equally weighted constant keys voices. Use the folded additive red pose `[1, 0, 0, -3]` for the first. For the second, use `[L, -a, -b ± 1e-10, 1]` from `[L, a, b] = oklab(0xff0000)`. These are complementary palette variations on opposite sides of the hue antipode. The CPU converts the folded red to opaque OKLab and gives the two variants opposite half arcs. The GPU receives the same packed stops for both variants and gives them the same arc, so at least one stays on the wrong side. The held-keys eligibility check sees the negative blend tag as coverage and treats the folded red as transparent. It misses the opposing hues that the shader compares after `blits_free_as_color`.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts
- size: function
- cause: the role eligibility check compares packed color representations before decoding blend tags
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
