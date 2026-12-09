## Member access on nested structs is rewritten as a runner input
- where: src/gpu/kernel.ts:51 (prefixed)
- scenario: Define helper structs for a calculation whose result has a member called out, then use `out.x = result.out.x;` in the shader body. The right side becomes `result.out.o_x` even though the helper struct still declares `x`. The pipeline fails instead of reading the nested member.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rewriting matches member names as runner bindings
- confidence: sure

## A shader parameter can collide with an ordinary WGSL local
- where: src/gpu/shader-patch.ts:196 (shaderPatch)
- scenario: Declare a scalar parameter gain and use `let params_gain = params.gain * phase; out.x = params_gain;`. The patch inserts its own `let params_gain` into the same scope and rewrites the parameter reference to that name. The valid body fails to compile instead of computing the scaled gain.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: function
- cause: generated parameter names share the user local namespace
- confidence: sure

## Motion runners accumulate after their easing curves are gone
- where: src/gpu/runner.ts:37 (cachedRunner)
- scenario: Keep a mix alive while editing and cueing tweens with CSS linear easings of different point counts. The packed curve length changes the motion runner's key on each new count. Removing the old voices and evicting their compiled kernels leaves every generated runner and WGSL body in the map held by the mix's channel lookup.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts
- size: design
- cause: lifetime cache uses variable-length easing data in its runner keys
- confidence: sure

## A local named base can redirect a table lookup to another voice's data
- where: src/gpu/shader-patch.ts:133 (withTables)
- scenario: In a shader body use the nested block `{ let base = 0u; out.x = table_grid(f32(base), 0.0); }` to sample column zero. Play two instances with different grids. The generated lookup uses the user local as the voice's buffer offset, so the instance whose values start later still reads from offset zero.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: function
- cause: generated table lookup captures a shadowed runner argument
- confidence: sure

## Evicting a pending kernel can keep a repeating sequence on the CPU
- where: src/gpu/kernels.ts:81 (Kernels.choose)
- scenario: Cycle through nine distinct sets of shader runners on successive frames while pipeline compilation takes longer than a cycle. The ninth request evicts the first pending build. Its next use starts a duplicate build, and the original completion cannot publish its pipeline or provide a stand-in. If requests keep outpacing compilation, all nine sets can keep restarting without using the pipelines that finish.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pending and compiled pipelines share an eviction policy that discards in-flight results
- confidence: sure

## A CPU-only role leader can move a GPU layer past an intervening layer
- where: src/gpu/kernel.ts:187 (kernel)
- scenario: Cue a CPU-only function patch writing y in role R, a standalone layer on a stacked color channel, and a GPU shader writing that color in role R, in that order. The CPU places R at the y voice, before the standalone layer. Eligibility leaves the y voice out of the GPU table, so the GPU puts R at the color voice after the standalone layer. The compiled kernel reports the color as available even though its compositing order is reversed.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/prepare.ts, src/gpu/stand-in.ts
- size: design
- cause: role placement uses only voices retained for GPU execution
- confidence: sure

## A repeated channel name can make the entire frame's shader invalid
- where: src/gpu/kernel.ts:130 (kernel)
- scenario: Build a shader patch whose writes list concatenates the outputs of two components that both write x, while the WGSL sets `out.x` and the JS returns x. The generated output struct declares `o_x` twice. Even unrelated valid voices fall to the CPU when the pipeline fails to compile.
- evidence: read
- severity: low
- fix: src/gpu/shader-patch.ts
- size: function
- cause: struct member generation assumes declared writes are unique
- confidence: sure

## Opposing angle voices in a role can turn the wrong way on the GPU
- where: src/gpu/kernel.ts:195 (kernel)
- scenario: Cue two GPU-capable voices in one role on a 360-degree angle, first at 180 degrees and second at 0 degrees, each at weight 0.5. The CPU detects cancellation and averages the two angles taken the short way from zero, giving -90 degrees. The GPU interpolates from 180 along the negative half turn, giving +90 degrees. Reversing the cue order changes the GPU result.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/wgsl/channels.ts
- size: function
- cause: two-member angular roles use ordered interpolation without the CPU cancellation rule
- confidence: sure

## Scalar parameters are typed as present when the shader can omit them
- where: src/gpu/shader-patch.ts:35 (ShaderSpec)
- scenario: Call `shaderPatch<I, O, { gain: number }>` and accidentally omit the optional params declaration. The callback can call `p.gain.toFixed(2)` with no type error. Cue the initial patch on the CPU and it throws because only names from the omitted declaration are initialized. A spec promising a required scalar should require its declaration.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the scalar declaration map is optional for a required parameter shape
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
<!-- done: 9 findings, files read: 9 -->
