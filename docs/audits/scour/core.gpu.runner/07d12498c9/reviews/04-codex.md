## A table call can bind to an unrelated shader helper
- where: src/gpu/shader-patch.ts:133 (withTables)
- scenario: Declare a table named grid and a shader helper named blits_table with two arguments. Use table_grid(phase, 0.0) and separately call the helper in the body. The table rewrite emits a five-argument blits_table call, then kernel scoping renames both calls to the user helper. The pipeline fails because the generated call has the wrong argument count.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: user helper scoping processes generated table calls
- confidence: sure

## A parameter binding can shadow a shader helper
- where: src/gpu/kernel.ts:106 (kernel)
- scenario: Declare the scalar parameter gain and a WGSL helper fn params_gain() -> f32. Write out.x = params.gain * params_gain(). The body reaches helper scoping with both a generated local and a helper using params_gain. Scoping renames the local and helper to the same name, so the call resolves to the local scalar and fails to compile.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts
- size: design
- cause: generated parameter names share the user's identifier namespace
- confidence: sure

## A failed kernel removes outputs that the compiled stand-in can still fold
- where: src/gpu/kernels.ts:86 (Kernels.choose)
- scenario: Start with a compiled kernel, then cue a non-staggered shader patch whose JS at supplies a valid value and whose WGSL compilation fails. The existing kernel can host the patch while compilation is pending. Once the request rejects, choose returns no candidates and all GPU channels disappear, including unrelated channels the same stand-in already folded.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: failed requests bypass the compiled stand-in search
- confidence: sure

## A wider stand-in can block a narrower stand-in that fits the role limit
- where: src/gpu/kernels.ts:109 (Kernels.choose)
- scenario: Keep compiled candidates for x and for x plus y, then cue a new hostable shader while nine visible roles are active. Let only one role write x and the other eight write y. The wider candidate ranks first and prepare accepts it; GpuSide stops searching and then rejects its nine-role table. The x-only candidate could have folded x with one role.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: table constraints are applied after committing to a candidate
- confidence: sure

## CPU-only role leaders can change the layer order of a GPU channel
- where: src/gpu/kernel.ts:187 (kernel)
- scenario: Cue a CPU-only function patch writing y in role R, then an independent GPU-compatible layer on x, then a GPU-compatible layer on x in R. The GPU frame drops the CPU-only voice before building the table, so lead selects the last voice and x folds its layers in the opposite order from the CPU. With a one-layer stack, the kept layer changes.
- evidence: read
- severity: high
- fix: src/gpu/eligible.ts, src/gpu/side.ts, src/gpu/prepare.ts
- size: design
- cause: role placement is computed from GPU rows without accounting for excluded leaders
- confidence: sure

## An ordinary struct member access can be rewritten as a runner field
- where: src/gpu/kernel.ts:54 (prefixed)
- scenario: Declare helpers defining structs Point with a field x and Sample with a field subject of type Point. In the body construct a Sample and read sample.subject.x to assign out.x. The textual rewrite turns that read into sample.subject.s_x although Point declares x, so valid shader code fails to compile.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/source.ts
- size: function
- cause: field rewriting does not distinguish a runner input from a nested member
- confidence: sure

## The table schema can be omitted even when at requires a table
- where: src/gpu/shader-patch.ts:43 (ShaderSpec.tables)
- scenario: Instantiate shaderPatch with T set to 'grid' and an at callback that calls params.grid(0, 0), but omit the optional tables declaration. The signature accepts this and with({ grid: [1] }) also typechecks. The CPU callback receives the array from extras and throws when it calls it. The table schema must be required when T names a table.
- evidence: read
- severity: medium
- size: design
- cause: the type makes required callback data optional in the schema
- confidence: sure

## Overlapping write lists produce an invalid WGSL output struct
- where: src/gpu/kernel.ts:130 (kernel)
- scenario: Compose a shader patch's declared writes from two lists that both include x. The CPU callback can return a normal x value, but kernel emits two members named o_x in the same output struct, so the whole GPU pipeline fails. The GPU path should normalize the write list or refuse the duplicate at patch creation.
- evidence: read
- severity: low
- fix: src/gpu/shader-patch.ts
- size: line
- cause: duplicate channel declarations are copied to WGSL verbatim
- confidence: sure

## A stand-in can exceed the values binding budget with hosted write masks
- where: src/gpu/stand-in.ts:69 (standIn)
- scenario: Compile a kernel using a shader with a lookup table that fills the device's values binding limit. Cue a second shader with no scalar or table parameters while the first stays active. The regular room check charges the new shader zero values and admits the frame. The stand-in hosts the new shader, adding a nonempty write mask to values, yet preparation checks only the expanded per-subject buffer. The resulting oversized values binding fails validation instead of choosing a fitting fallback.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted masks are missing from the values budget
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
