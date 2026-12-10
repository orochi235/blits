## A shader-local struct named params is rewritten into voice parameter reads
- where: src/gpu/wgsl/source.ts:62 (prefixed)
- scenario: Declare a helper struct `Tint` with a `gain: f32` field, declare a per-voice parameter named gain, then use `{ let params = Tint(0.25); out.level = params.gain; }` in the shader body with the voice parameter bound to 0.75. WGSL lexical scope makes this a read of the struct's 0.25, but the generated runner reads the voice's 0.75. The same rewrite affects a local struct named subject.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-bindings.ts
- size: design
- cause: field rewriting ignores local bindings
- confidence: sure

## A helper named like a table lookup is rejected even when it never reads the table
- where: src/gpu/wgsl/shader-bindings.ts:54 (shaderBindings)
- scenario: Add a table named `curve` to a shader patch whose shared helper source already defines a pure `fn table_curve(x: f32, y: f32) -> f32 { return x + y; }`. The constructor rejects the helper declaration itself as a read outside the body, even if the helper is unused and the patch never needs to look up the table from a helper.
- evidence: read
- severity: low
- size: function
- cause: table call detection also matches function declarations and runs before scoping
- confidence: sure

## A stagger can move an exact fractional-duration repeat boundary back one pass
- where: src/gpu/wgsl/timing.ts:62 (blits_clock)
- scenario: Run a looping shader patch of duration `1000 / 60` ms from time zero, with two named subjects delayed by zero and `5 * duration`. At time `8 * duration` the delayed subject has CPU elapsed 50 ms, exactly the start of pass 3. The GPU row starts at pass 8 with local raw time zero, but the packed delay is 83.33333587646484 and five packed durations multiply to 83.33332824707031. The shader treats the subject as just before the seam and yields pass 2 with phase almost 1. A shader that writes phase or switches on pass_index visibly disagrees.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts
- size: design
- cause: f32 pass boundaries drift relative to packed stagger delays
- confidence: sure

## An ordered color role drops tagged colors from shader members
- where: src/gpu/wgsl/channels.ts:72 (roleLerpWgsl)
- scenario: Cue two equal-weight shader patches in one `color(overlay())` role, each returning the additive red pose `[1, 0, 0, -3]` produced by folding red through `color(add())`. The CPU ordered lerp converts both tagged poses to opaque red with `freeColor` and produces one red layer. The GPU's ordered lerp mixes the tags as coverage and then `blits_store_layer` clears the negative coverage, leaving an empty stack. A single such shader member is already handled by the ordered fold.
- evidence: read
- severity: medium
- size: function
- cause: ordered role interpolation consumes tagged input as premultiplied OKLab
- confidence: sure

## Ordered hue keys enter a role before their interpolated color is clipped
- where: src/gpu/wgsl/channels.ts:341 (travel)
- scenario: In an `ink(overlay())` role, blend a member halfway between red and blue keyframes with a second member held at green. The red-to-blue OKLCH midpoint is out of sRGB gamut. The CPU key interpolation stores that midpoint as a clipped single layer before the role reads it, so the next hue interpolation starts from that layer's converted OKLab color. The GPU key interpolation hands the unclipped midpoint to the role and clips after the role lerp, so it takes a different hue path and produces a different layer.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys.ts
- size: function
- cause: ordered key interpolation skips the conversion through a stored layer
- confidence: sure

## GPU color roles ignore a channel's replacement lerp
- where: src/gpu/wgsl/channels.ts:72 (roleLerpWgsl)
- scenario: Before making a kit with `color(overlay())`, replace the channel's writable `lerp` with `(a, b, u) => u < 0.75 ? a : b` to hold the first alternative until the transition is three quarters complete. Cue two differently colored shader patches in one role at equal weights. The CPU role uses the replacement and holds the first color, but the GPU still interpolates the two colors. `codeFor` records that the lerp is no longer stock and the keys pack checks that flag, but GPU role interpolation ignores it.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: function
- cause: GPU role eligibility ignores the channel lerp identity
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

<!-- done: 6 findings, files read: 8 -->
