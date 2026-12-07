## Stand-in kernels can move a role past an intervening voice
- where: src/gpu/stand-in.ts:56 (standIn)
- scenario: A new non-hostable runner writes only y and leads a role, an independent voice writes an ordered color channel, and a later member of the same role writes that color. While compiling, the stand-in drops y and removes the leader. The role's color layer then goes after the independent layer instead of before it.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts if representing placement-only rows
- size: function
- cause: pruning voices without preserving role placement
- confidence: sure

## Revisiting a cached kernel leaves ready pointing at another pipeline
- where: src/gpu/kernels.ts:77 (Kernels.choose)
- scenario: Request a kernel for 100 subjects, request one for 200, then switch back to 100 while the two compile. Awaiting ready waits on the 200-subject pipeline, which can still be pending after the current pipeline is usable or resolve while the current pipeline is pending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: readiness assigned only on cache misses
- confidence: sure

## A compilation completing after clear repopulates the discarded kernel list
- where: src/gpu/kernels.ts:86 (Kernels.choose)
- scenario: Close the GPU side while a pipeline is compiling. The close clears the kernel cache, but a successful completion inserts the kernel into compiledOnes and invokes the invalidation callback again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending completion survives cache clear
- confidence: sure

## Compiled pipelines accumulate for every distinct subject count
- where: src/gpu/kernels.ts:72 (Kernels.choose)
- scenario: A long-lived GPU mix repeatedly registers subject lists of different lengths. Every length retains its pipeline and shader metadata for the side's lifetime, and each later pending compile scans all the successful entries.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: kernel cache has no eviction
- confidence: sure

## Stock runner layouts remain cached after all their mixes close
- where: src/gpu/runner.ts:32 (cachedRunner)
- scenario: An editor opens and closes projects whose GPU mixes use different numeric channel names. Each host layout remains in the module-level map after the project closes, so visiting more layouts keeps increasing retained runner metadata.
- evidence: read
- severity: low
- fix:
- size: design
- cause: process-wide strong cache of caller-defined layouts
- confidence: sure

## Retired shaders keep increasing the subject buffer's required width
- where: src/gpu/bounds.ts:21 (overBinding)
- scenario: Run a shader that reads many fields with a short subject list, retire it, then register enough subjects that current numeric patches fit but the retired shader's fields do not. The binding check uses every runner ever seen and rejects the entire GPU fold, even though none of the active runners reads those fields.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts, src/gpu/side.ts
- size: design
- cause: historical runners determine the active subject layout
- confidence: sure

## A retired shader that fails compilation can keep later shaders off the GPU
- where: src/gpu/kernels.ts:74 (Kernels.choose)
- scenario: Cue a shader with a WGSL typo, let compilation fail, then retire it and cue a corrected shader. The new pipeline still includes the invalid runner from known, so it fails with the same typo. Removing the offending voice does not restore GPU output.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: all previously encountered shader bodies are compiled together
- confidence: sure

## Independently valid shader helpers can collide when combined
- where: src/gpu/kernel.ts:102 (kernel)
- scenario: Two shader patches provide different definitions of a helper named gain. Each compiles alone. Using both in the same mix emits both module-scope declarations, so the pipeline fails and every channel falls back.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts
- size: design
- cause: helper deduplication compares whole source strings and shares one namespace
- confidence: sure

## Whitespace around a WGSL member dot breaks shader field rewriting
- where: src/gpu/kernel.ts:50 (prefixed)
- scenario: A formatter writes out . x or subject. x. WGSL accepts whitespace between these tokens, but the rewriter leaves the reference unchanged while the generated structs have o_x or s_x, so compilation fails.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member rewriting requires adjoining tokens
- confidence: sure

## Table-call parsing rejects valid coordinate expressions
- where: src/gpu/shader-patch.ts:113 (callArgs)
- scenario: Use table_grid(array<f32, 2>(0.0, 1.0)[0], 0.0), or put a trailing comma after the second coordinate in a multiline call. The parser counts the type argument comma or trailing comma as another argument and shaderPatch throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: argument splitting tracks only parentheses
- confidence: sure

## Commented-out table calls can make shaderPatch throw
- where: src/gpu/shader-patch.ts:136 (withTables)
- scenario: Leave a comment such as // Example: table_grid(x, y in a patch with a grid table. The matcher enters the comment and attempts to parse the text as a call, potentially consuming the next statement or throwing for the missing parenthesis.
- evidence: read
- severity: low
- fix:
- size: function
- cause: table rewriting scans comment contents
- confidence: sure

## Unbound shader parameters have different CPU and GPU defaults
- where: src/gpu/shader-patch.ts:230 (shaderPatch)
- scenario: Cue a shader patch declaring gain before calling with(), with JS and WGSL each assigning gain to x. The GPU packs 0 for gain, but the JS parameter object has no gain property, so CPU fallback gives undefined.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scalar defaults are applied only when packing GPU values
- confidence: sure

## Delayed voices can wrap their pass index after the base is clamped
- where: src/gpu/columns.ts:51 (passBits)
- scenario: Seek a repeating 1 ms shader voice with nonuniform subject delays beyond pass 2147483647, with a subject advanced by two passes. The CPU clock returns the actual pass, and the GPU clamps the base to the i32 maximum but then adds the per-subject offset as i32, producing a negative pass for that subject instead of saturating.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: function
- cause: pass saturation precedes the subject offset
- confidence: sure

## Stand-in scoring counts hosted voices it has already removed
- where: src/gpu/stand-in.ts:60 (standIn)
- scenario: One cached kernel can give x directly and cannot give y or z, whose new voices would need hosting. Another cached kernel can give y by hosting its voice. The first candidate counts two hosted voices even though it runs neither, so the equal-channel comparison picks the second candidate and does CPU work that the first candidate needs none of.
- evidence: read
- severity: low
- fix:
- size: function
- cause: returned hosting set includes pruned voices
- confidence: sure

## A failed kernel leaves reasons empty while all GPU channels are unavailable
- where: src/gpu/kernels.ts:92 (Kernels.choose)
- scenario: Cue a shader whose WGSL fails compilation while all voices pass eligibility. channel() returns null for every channel, but reasons() stays empty because choose reports the same null as an in-progress compile and the GPU side records no reason for it.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/reasons.ts
- size: function
- cause: kernel selection discards the distinction between failure and pending
- confidence: sure

## Files read
src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/compile.ts
src/gpu/kernel.ts
src/gpu/kernels.ts
src/gpu/reasons.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts
src/gpu/stand-in.ts

<!-- done: 15 findings, files read: 9 -->
