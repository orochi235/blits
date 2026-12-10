## A table argument comparison can be mistaken for a WGSL type template
- where: src/gpu/wgsl/source.ts:36 (callArgs)
- scenario: Use `let préarray = phase; out.y = table_grid(select(0, 1, préarray < 0.5), 0);` in a shader patch with a two-column table. The tokenizer ends the identifier with an ASCII token spelled `array`, treats the comparison as a template opener, and throws that the table call has no closing parenthesis. The valid comparison should select the table column normally.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ASCII-only identifier tokenization
- confidence: sure

## Ordered-color roles interpolate blend-pose tags as alpha
- where: src/gpu/wgsl/channels.ts:72 (roleLerpWgsl)
- scenario: On a `color(overlay())` channel, cue two shader patches in the same role at equal positive weights. One returns the result of `color(add()).merge(red, [0, 0, 0, 0])`, a valid four-number color pose with tag -3, and the other returns an opaque blue OKLab contribution. The CPU converts the red pose to opaque OKLab before averaging. The GPU averages the raw alpha slots to -1 and `blits_store_layer` discards the whole role, so the visible overlay disappears.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ordered interpolation skips conversion of tagged endpoints
- confidence: sure

## A one-axis stock numeric vector falls off the GPU
- where: src/gpu/wgsl/channels.ts:194 (ruleOf)
- scenario: Use `vec(1, sum())` for a one-component position and cue a GPU-compatible keys patch with tuple values such as `[0]` and `[10]`. The stock rule takes the scalar-only branch because its width is one and then rejects its array rest. The GPU support table lists vectors of stock numbers, and the GPU already represents a one-axis vector for angles.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: function
- cause: channel width is used to infer scalar representation
- confidence: sure

## Vectors of numeric min, norm, screen and darken have no documented GPU fold
- where: src/gpu/wgsl/channels.ts:203 (ruleOf)
- scenario: Put `vec(2, min())` in a GPU kit as a pair of clip limits and cue ordinary two-component keys. Each scalar minimum has a GPU implementation and the GPU support table lists vectors of these rules, but the recipe is only recognized on the scalar constructor object and only ported if its rest is a number. The vector channel stays on the CPU. The same path drops vectors of numeric `norm()`, `screen()` and `darken()`.
- evidence: read
- severity: low
- fix:
- size: function
- cause: extreme recipes are only recognized for scalar channels
- confidence: sure

## A delayed subject can render the previous pass at an exact 60 Hz seam
- where: src/gpu/wgsl/timing.ts:64 (blits_clock)
- scenario: In the staggered keys setup from test/gpu/stagger.gpu.ts, use duration `1000 / 60`, delays 0 and `5 * duration`, a repeating patch with first key 10 and last key 20, and sync at `8 * duration`. The delayed subject's CPU elapsed time is exactly 50 ms, which starts pass 3 at value 10. The packed base is pass 8 and the delayed GPU time is about -83.333335876 ms. The GPU duration is about 16.666666031 ms, so the reconstructed pass -5 seam lands above that time. The remainder correction puts the subject in pass 2 at phase almost 1, so it renders almost 20.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts, src/gpu/timings.ts
- size: design
- cause: independent f32 rounding of delay and period loses the seam
- confidence: sure

## Customized extrema and blend channels still run their original arithmetic on the GPU
- where: src/gpu/wgsl/channels.ts:201 (ruleOf)
- scenario: Take `const limit = min(); limit.lerp = (a, b, u) => u < 0.75 ? a : b` before building a kit, and cue two equal-weight shader patches writing 0.2 and 0.8 in one role. The CPU uses the channel's declared lerp and folds 0.2. The GPU still recognizes the original minimum recipe and folds 0.5. Overriding the fold callbacks on a recognized extrema or blend channel similarly leaves its old fold selected. Stock numeric recipes already check that the arithmetic callbacks still match.
- evidence: read
- severity: medium
- fix: src/values/color/extremes.ts, src/values/color/blend-modes.ts, src/values/color/stacked-modes.ts
- size: design
- cause: recipe registration trusts identity after arithmetic changes
- confidence: sure

## A shader helper named params prevents binding documented scalar reads
- where: src/gpu/wgsl/shader-bindings.ts:66 (shaderBindings)
- scenario: Declare the scalar `gain`, add the legal helper `fn params() -> f32 { return 2.0; }`, and use `out.y = params() * params.gain;` in the shader body. Helper scoping renames both uses before the binding function sees them. The helper call survives, but the scalar read no longer starts with `params.`, so the kernel tries to read a member from the renamed function and fails to compile.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: helper scoping rewrites the scalar namespace before binding
- confidence: sure

## Two opposite angles in a role can point 180 degrees apart on CPU and GPU
- where: src/gpu/wgsl/channels.ts:141 (blits_role_turn)
- scenario: Cue two equally weighted constant shader patches writing 76.3° and 256.3° to an `angle()` channel in one role. On the CPU they are exactly opposite, directions cancel, and averaging their rest-relative angles gives -13.7°. The packed f32 values wrap to about 76.300003° and -103.700012°. The GPU's delta becomes about +179.999985°, bypasses the exact half-turn check, and averages to about 166.3°.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: antipodal test requires exact equality after converting the inputs to f32
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/source.ts
src/gpu/wgsl/timing.ts

<!-- done: 8 findings, files read: 8 -->
