## A stand-in can move a role behind an intervening voice
- where: src/gpu/stand-in.ts:56 (standIn)
- scenario: A newly encountered, non-hostable runner writes only Y and is the first showing member of a role. An ordinary X voice follows it, then another member of the role writes X. A stand-in can give X but keeps Y on the CPU. Dropping the Y-only voice moves the role's X fold from before the ordinary X voice to after it, changing X for an order-dependent channel such as a layer stack.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts, src/gpu/prepare.ts
- size: design
- cause: filtering voices drops role leaders
- confidence: sure

## A pending compile repopulates the kernel cache after close
- where: src/gpu/kernels.ts:86 (Kernels.choose)
- scenario: Request a channel, close the GPU side before its asynchronous pipeline finishes, and let compilation succeed. clear() empties compiledOnes, then the fulfillment handler pushes the pipeline back into the closed side and calls the invalidation callback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: completion survives cache teardown
- confidence: sure

## The readiness promise can describe a different subject list
- where: src/gpu/kernels.ts:77 (Kernels.choose)
- scenario: Request a channel with one subject count, change to a second count and request again, then return to the first count and request its cached kernel. ready still tracks the second kernel, so it can reject or resolve while the first kernel needed by the current fold has the opposite status.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: readiness updated only on cache misses
- confidence: sure

## Kernel cache grows with every distinct subject count
- where: src/gpu/kernels.ts:71 (Kernels.choose)
- scenario: A long-lived mix follows a growing set of subjects and requests a GPU channel as the count changes. Each count retains its own compiled pipeline and generated code for the side's lifetime, and a pending compile scans the full list of successful kernels for stand-ins.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded cache keyed by subject count
- confidence: sure

## Removing a shader that failed compilation leaves later kernels broken
- where: src/gpu/kernels.ts:74 (Kernels.choose)
- scenario: Compile a mix with a valid shader patch, then cue a shader containing a WGSL typo. After the new kernel fails, drop the faulty voice and request the valid channel again. The failed cache entry still applies, and changing the subject count recompiles the faulty runner because known retains every runner ever used.
- evidence: read
- severity: high
- fix:
- size: design
- cause: historical runners remain mandatory in every kernel
- confidence: sure

## Dropped shader fields can make a later fold exceed the subject binding limit
- where: src/gpu/bounds.ts:22 (overBinding)
- scenario: Run a shader with forty subject fields on a small list, drop it, and register one million subjects on a device with a 128 MiB binding limit. A fieldless scalar fold fits in about 4 MB, but the bound check still counts forty fields from the historical runner and refuses all GPU channels.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/kernels.ts, src/gpu/kernel.ts
- size: design
- cause: subject layout grows with inactive runners
- confidence: sure

## The global runner cache retains schemas after their mixes are gone
- where: src/gpu/runner.ts:35 (cachedRunner)
- scenario: Create and close GPU mixes for user-generated compositions whose channel names or channel sets vary. The host runner alone inserts one entry per distinct schema, and the module-level map retains all keys, field names and WGSL bodies for the lifetime of the process.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/runners/keys.ts, src/gpu/runners/motion.ts, src/gpu/runners/wave.ts
- size: design
- cause: unbounded strong cache with process lifetime
- confidence: sure

## WGSL member access with whitespace misses the generated names
- where: src/gpu/kernel.ts:50 (prefixed)
- scenario: Set a shader body to `out .x = subject .x * params .gain;` with matching declarations and a matching CPU implementation. The substitutions require adjacent tokens, so the generated shader still refers to the original member names and fails compilation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member rewrite matches formatting instead of tokens
- confidence: sure

## A commented-out table call can make shaderPatch throw
- where: src/gpu/shader-patch.ts:144 (withTables)
- scenario: Declare a table named map and put `// table_map(x)` above a valid shader statement while sketching the code. The constructor treats the comment as a real one-argument call and throws, even though WGSL ignores the line.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: table rewriter scans comments as code
- confidence: sure

## Unbound scalar parameters are zero on the GPU and missing on the CPU
- where: src/gpu/shader-patch.ts:230 (shaderPatch)
- scenario: Declare the scalar parameter gain and use the patch returned by shaderPatch directly. For matching implementations of `gain + 1`, the GPU returns 1 from the zero-initialized descriptor and the CPU returns NaN because its parameter object has no gain.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: CPU and GPU build parameters from different defaults
- confidence: sure

## A stand-in can be chosen even when hosted values cannot fit
- where: src/gpu/kernels.ts:104 (Kernels.choose)
- scenario: Two compiled kernels for the same subject count can stand in. The one that covers more channels needs to host a newly seen shader, whose per-subject payload exceeds the buffer limit, while the narrower choice omits the shader's channel and needs no hosting. choose returns only the wider choice, and dispatch gives up on an unhosted preparation instead of using the narrower kernel.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/prepare.ts
- size: design
- cause: stand-in ranking ignores whether preparation can succeed
- confidence: sure

## Separate shaders declaring the same helper name cannot run together
- where: src/gpu/kernel.ts:102 (kernel)
- scenario: Cue two independently written shader patches, each defining a function named `shape` with a different body and calling its own helper. Each compiles alone, but combining them emits both declarations into one WGSL module, where the duplicate function name prevents either patch from running.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts
- size: design
- cause: runner helpers share a module namespace
- confidence: sure

## A table coordinate using an array constructor is split into extra arguments
- where: src/gpu/shader-patch.ts:123 (callArgs)
- scenario: Use `table_map(array<f32, 2>(1.0, 2.0)[0], 0)` in a shader. The comma in the array type is counted as a top-level argument separator, so shaderPatch rejects a valid two-coordinate call.
- evidence: read
- severity: low
- fix:
- size: function
- cause: argument scanner tracks parentheses only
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

<!-- done: 13 findings, files read: 9 -->
