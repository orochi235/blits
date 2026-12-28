## Voices using the same authored shader share private scratch state
- where: src/gpu/kernel.ts:198 (kernel)
- scenario: Cue the counter shader from test/gpu-kernel.test.ts twice using the same patch on a sum channel. Its helper increments a zero-initialized private counter and the JS at returns 1. Both GPU rows call the same runner within one invocation, so the second reads the counter left by the first and returns 2. The GPU sum is 3 where the CPU sum is 2. Calling with() to bind two different parameter sets also preserves the shared runner.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/authored.ts
- size: design
- cause: invocation-private variables persist across voice evaluations
- confidence: sure

## Typed shader bindings can be used without being declared
- where: src/gpu/shader-patch.ts:41 (ShaderSpec)
- scenario: Create shaderPatch<Cell, Pose, { gain: number }> with an at callback returning params.gain but omit spec.params. This typechecks, as does calling with({ gain: 2 }), but with discards gain and the first CPU read throws from the proxy. An explicit table-name generic likewise permits omitting tables while typing the corresponding lookup as callable. The declarations should be required when the callback type promises those bindings.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts
- size: design
- cause: optional declarations for required bindings
- confidence: sure

## The GPU freezes a looping shader's pass index at the i32 limit
- where: src/gpu/columns.ts:60 (passBits)
- scenario: Run a 1 ms shader patch with loop: true and use pass parity to select a value, via setting.pass % 2 in JS and pass_index & 1i in WGSL. Seek the voice to 2 ** 31 ms, about 25 days. The CPU reads an even pass and continues alternating, while passBits pins every later pass at the odd value 2147483647. The repository already exercises large loop seeks in test/engine/trace/trace.test.ts. The GPU should preserve the answer or leave the voice on the CPU when its pass cannot fit.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts, src/gpu/table.ts, src/gpu/row-clock.ts
- size: design
- cause: silent saturation of an observable pass index
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 3 findings, files read: 5 -->
