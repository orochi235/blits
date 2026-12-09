## A failed specialization discards stand-ins that were already folding unaffected channels
- where: src/gpu/kernels.ts:86 (Kernels.choose)
- scenario: Compile a kernel for a mix with x and y, then add a staggered shader writing y whose compilation rejects. While compilation is pending, the old kernel can still fold x. After rejection the same frame loses x as well, even though that stand-in remains ready and its x result is independent of the rejected shader.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: failed status returns before stand-in selection
- confidence: sure

## Prefixing a patch's output names also rewrites unrelated WGSL member accesses
- where: src/gpu/kernel.ts:51 (prefixed)
- scenario: Declare a helper struct containing an `out` member whose struct has an `x` member. Use `out.x = sample.out.x;` in the patch body. The generated expression reads `sample.out.o_x` even though that struct still declares `x`. The valid shader fails to compile. Nested members named `subject` and `params` have the same problem.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member rewriting ignores the receiver of the matched identifier
- confidence: sure

## Table lookup rewriting corrupts calls of function names with a Unicode prefix
- where: src/gpu/shader-patch.ts:123 (withTables)
- scenario: Declare a table named `map` and a valid WGSL helper named `étable_map` that takes two coordinates. Calling `étable_map(0.0, 0.0)` in the shader body gets rewritten to a call of `éblits_table`; helper scoping subsequently has no matching helper to rename.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ASCII word boundary splits a WGSL identifier
- confidence: sure

## An optional scalar parameter is accepted by with() but throws when it is omitted
- where: src/gpu/shader-patch.ts:231 (shaderPatch)
- scenario: Declare `P = { gain?: number }` with `params: { gain: 'f32' }` and a CPU fallback that reads `gain ?? 0`. Calling `with({})` typechecks but throws for missing gain, even though the base patch already supplies 0. The call contract should require the declared scalar binding or honor its optionality.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the binding type preserves optionality that runtime validation rejects
- confidence: sure

## A role can move behind an intervening voice when its first member writes a CPU-only channel
- where: src/gpu/kernel.ts:187 (kernel)
- scenario: Cue a CPU-only y patch in role R, then an unroled red shader on an ordered color channel x, then a blue shader on x in R, all visible for the same subject. The CPU places R at the y member and stacks blue before red. Eligibility removes the y row before kernel selection, so the GPU uses the blue member as the lead and stacks red before blue. The same loss occurs before stand-in selection can preserve a placeholder.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/kernels.ts, src/gpu/prepare.ts, src/gpu/stand-in.ts
- size: design
- cause: role leadership is computed from the filtered GPU roster
- confidence: sure

## Generated scalar names can collide with locals in a shader body
- where: src/gpu/shader-patch.ts:196 (shaderPatch)
- scenario: Declare the scalar parameter gain and write `let params_gain = 2.0 * params.gain; out.x = params.gain + params_gain;` in the shader body. The generated function injects its own `let params_gain` into the same scope and rewrites the sum to `params_gain + params_gain`, losing the distinction between the bound value and the local.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: function
- cause: generated parameter identifiers share the user's local namespace
- confidence: sure

## Duplicate entries in writes generate duplicate WGSL struct members
- where: src/gpu/kernel.ts:129 (kernel)
- scenario: Compose two lists of shader writes with array spread, with x appearing in both, and provide the single assignment `out.x = 1.0;`. The constructor and cue accept the list, but the generated output struct declares `o_x` twice, so the GPU cannot fold any channel in the kernel.
- evidence: read
- severity: low
- fix: src/gpu/shader-patch.ts
- size: function
- cause: a channel list is emitted as declarations without validating uniqueness
- confidence: sure

## Cyclic workloads can evict every compilation before its next use
- where: src/gpu/kernels.ts:81 (Kernels.choose)
- scenario: Rotate through nine registered list lengths across frames, with the same GPU voices, and let each asynchronous pipeline finish after its entry has been displaced by the next eight requests. The completion handler ignores each evicted entry. Revisiting a length launches its compilation again, so none of the nine ever becomes reusable or eligible as a stand-in while the rotation continues.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: in-flight entries compete in the same LRU as usable pipelines
- confidence: sure

## A pipeline rejection can be logged without its actual error
- where: src/gpu/compile.ts:68 (compile)
- scenario: The shader module validates and reports an empty compilation message list, but WebGPU rejects pipeline creation, for example because the shader exceeds a pipeline resource limit. The log appends an empty string and drops the rejection message. Callers relying on the library's console output lose the pipeline diagnostic.
- evidence: read
- severity: low
- fix:
- size: line
- cause: an empty shader-message string suppresses the pipeline-error fallback
- confidence: sure

## GPU reasons list channels that the GPU is still folding
- where: src/gpu/reasons.ts:30 (Reasons.note)
- scenario: Cue three shaders in one role, each writing a scalar angle and an opacity sum. The angle's three-way mean stays on the CPU while opacity can still fold on the GPU. Each angle reason lists both angle and opacity because Reasons.note takes its channel list from the whole patch.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/side.ts
- size: design
- cause: eligibility reasons do not carry the affected channel subset
- confidence: sure

## The runner cache retains every ordering of a patch's channels
- where: src/gpu/runner.ts:50 (cachedRunner)
- scenario: In a long-lived animation editor, build waves or keys from the current track order and replace the preview voice after track reorders. A ten-track clip can generate millions of runner keys even without changing the channel set. Retired patches can be collected and old pipelines can be evicted, but every distinct order leaves a Runner and its generated source in the mix's strong Map.
- evidence: read
- severity: low
- fix: src/gpu/runners/wave.ts, src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: design
- cause: a lifetime cache keys generated source by ordered channel lists
- confidence: sure

## Two equally weighted opposite angles produce different CPU and GPU poses
- where: src/gpu/kernel.ts:194 (kernel)
- scenario: Cue two GPU shader voices for a 360-degree angle in the same role, at full weight and in the order −90°, +90°. The CPU detects cancellation and averages the angles taken from zero, yielding 0°. The GPU's incremental interpolation wraps the +180° difference to −180°, yielding −180° after the role folds. Eligibility only excludes roles with at least three angle writers, so this two-member role reaches the kernel.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/wgsl/channels.ts
- size: function
- cause: shortest-path interpolation lacks the circular mean's cancellation rule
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
<!-- done: 12 findings, files read: 9 -->
