## Switching back to a cached kernel leaves GPU readiness tied to a different kernel
- where: src/gpu/kernels.ts:77 (Kernels.choose)
- scenario: Ask for subject count 1, then 2, then 1 again while the second pipeline is pending → ready still waits for the two-subject pipeline, even if the current one-subject pipeline is ready. A failure of the two-subject pipeline likewise rejects readiness for a working current kernel.
- evidence: read
- severity: medium
- size: function
- cause: readiness updated only on cache misses
- confidence: sure

## A pending compile restores a kernel after teardown
- where: src/gpu/kernels.ts:86 (Kernels.choose)
- scenario: Dispose the GPU side while a pipeline is compiling → clear empties the kernel cache, then the pending success handler stores the compiled pipeline in compiledOnes and calls the completion callback on the disposed side. Even with no pending build, clear leaves the runner registry strongly reachable through the closed side.
- evidence: read
- severity: medium
- size: function
- cause: incomplete kernel teardown
- confidence: sure

## Unbound scalar parameters disagree between CPU and GPU
- where: src/gpu/shader-patch.ts:229 (shaderPatch)
- scenario: Play a base shader patch declaring scalar parameter gain and reading it in both halves before any with call → WGSL reads zero from the descriptor, while JS receives undefined and can produce NaN or return no value for the channel.
- evidence: read
- severity: medium
- size: function
- cause: scalar defaults applied only to the descriptor
- confidence: sure

## Table rewriting interprets WGSL comment text as syntax
- where: src/gpu/shader-patch.ts:113 (callArgs)
- scenario: Use table_grid(phase /* x, in seconds */, 0.0) in otherwise valid WGSL → the comma inside the block comment becomes a third argument separator and shaderPatch throws.
- evidence: read
- severity: medium
- size: function
- cause: comment-blind argument scanner
- confidence: sure

## A stand-in can move a role past an intervening layer
- where: src/gpu/stand-in.ts:56 (standIn)
- scenario: In voice order, play role R on y, a normal layer on x, then role R on x. If a new non-hostable runner writing y leaves only x on the stand-in, the first R row is dropped even when its runner is available. The kernel then folds the later R layer after the normal x layer. The full fold puts R before that layer, which gives a different color on an order-dependent stack.
- evidence: read
- severity: high
- size: function
- cause: filtering rows by output writes loses role anchors
- confidence: sure

## One voice's first warning suppresses later, different CPU fallback warnings
- where: src/gpu/reasons.ts:38 (Reasons.note)
- scenario: A GPU voice is first kept on the CPU because its role blends three angle contributors, then later trips a different exclusion such as buffer room. The new reason appears in the list and is recorded as told, but warnOnce still sees the same voice object and suppresses it. A later voice with the same channels and new reason cannot warn either.
- evidence: read
- severity: low
- size: line
- cause: warning deduplication keyed by voice instead of reason
- confidence: sure

## Compile failures and pending stand-ins leave missing channels unexplained
- where: src/gpu/kernels.ts:92 (Kernels.choose)
- scenario: A shader passes eligibility but its pipeline fails to compile, or a newly pending kernel has no stand-in for one of its channels. The channel is unavailable on the GPU, yet reasons() can return an empty list because the selector only returns null or the surviving outputs and supplies no fallback reason.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/kernels.ts
- size: function
- cause: kernel fallback bypasses reason reporting
- confidence: sure

## Kernels retain every subject count and runner generation for the mix lifetime
- where: src/gpu/kernels.ts:76 (Kernels.choose)
- scenario: Repeatedly register the current members of a changing collection, or play a succession of new shader patches. Every distinct subject count and runner generation retains its shader source and pipeline in built, with successful builds also held in compiledOnes. No entry is retired while the mix runs, and every stand-in search visits all completed builds.
- evidence: read
- severity: medium
- size: design
- cause: unbounded historical pipeline cache
- confidence: sure

## Retired shaders can permanently block an otherwise valid GPU fold
- where: src/gpu/kernels.ts:74 (Kernels.choose)
- scenario: Play a shader with a WGSL typo, let compilation fail, and remove it. Even if the next frame has only valid voices, the failed kernel is reused when the key matches, and a fresh key still compiles every previously met runner, including the bad shader. The mix cannot recover its GPU channels.
- evidence: read
- severity: high
- size: design
- cause: retired or failed runners remain in every kernel
- confidence: sure

## Stock runner cache keeps dynamic channel names after their mixes are gone
- where: src/gpu/runner.ts:32 (cachedRunner)
- scenario: Create and close mixes for successive documents or datasets whose numeric channels are named from their IDs. Each distinct channel set interns a host runner in the module-level Map. Closing and dropping the mixes leaves the runner keys, generated WGSL, and channel lists strongly reachable for the process lifetime.
- evidence: read
- severity: medium
- size: design
- cause: global runner cache has no eviction or weak owner
- confidence: sure

## Ordinary whitespace in shader field accesses breaks compilation
- where: src/gpu/kernel.ts:52 (prefixed)
- scenario: Format a shader assignment as out . x = subject . value; or read params . gain. WGSL permits whitespace around the dot, but the rewrite misses those accesses while the generated struct and parameter declarations still use prefixed names. The pipeline rejects the otherwise valid shader.
- evidence: read
- severity: medium
- size: function
- cause: member rewrite requires tokens to be adjacent
- confidence: sure

## Compile diagnostics can replace the original pipeline error
- where: src/gpu/compile.ts:65 (compile)
- scenario: Pipeline creation rejects and getCompilationInfo also rejects, for example when the implementation cannot retrieve diagnostics. The diagnostic await exits before the log and throw, so ready reports the diagnostic error instead of the original pipeline failure.
- evidence: read
- severity: low
- size: function
- cause: diagnostic retrieval can interrupt error propagation
- confidence: sure

## Historical shader fields can exhaust the subject binding after their voices are gone
- where: src/gpu/bounds.ts:21 (overBinding)
- scenario: After a field-heavy shader stops, register a larger subject list and play a shader that reads no fields. The checked and compiled subject stride still includes the retired shader's fields, so every channel falls back once that historical layout exceeds the binding limit even though the current voices fit.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts, src/gpu/side.ts
- size: design
- cause: binding layout uses accumulated runner fields
- confidence: sure

## Scalar parameters supplied by prototype getters vanish from the CPU patch
- where: src/gpu/shader-patch.ts:229 (shaderPatch)
- scenario: Pass an object with a numeric gain getter on its prototype to with(). Validation and descriptor packing both read the getter successfully. The CPU parameters use object spread, which drops the inherited property, so the CPU reads undefined while the GPU gets the supplied gain.
- evidence: read
- severity: low
- size: function
- cause: CPU and GPU capture parameters through different property lookups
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

<!-- done: 14 findings, files read: 9 -->
