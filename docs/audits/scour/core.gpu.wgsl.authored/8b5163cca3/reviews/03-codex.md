## Kernel timing structs are visible to authored shaders
- where: src/gpu/wgsl/authored.ts:99 (ENGINE)
- scenario: A body with no helpers writes `out.v = BlitsClock(true, 0.0, 0.25, 0i).phase;`. The free name passes validation and resolves to the kernel's own struct. Free kernel names are supposed to be refused when the patch is made. The same gap exists for BlitsTake.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete kernel-name filter
- confidence: sure

## A table intercepts calls to an explicitly declared module helper
- where: src/gpu/wgsl/authored.ts:212 (boundBody)
- scenario: A patch declares a grid table and a helper `fn table_grid() -> f32 { return 1.0; }`. Calling `table_grid()` in the body throws a table arity error at patch creation, even though the same call resolves to the helper inside another helper. A two-argument module helper with that name instead silently reads the grid in the body. Module declarations should resolve consistently, or the conflicting declaration should be rejected explicitly.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: table binding precedes module name resolution
- confidence: sure

## Module renaming rewrites storage access modes
- where: src/gpu/wgsl/authored.ts:260 (scopedHelpers)
- scenario: Helpers include a function named `read` and a declaration containing `ptr<storage, f32, read>` or `var<storage, read>`. The access-mode token is classified as a reference to the function and prefixed. The rewritten WGSL has an invalid access mode even though `read` is legal as a helper name and as an access mode in its respective positions.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scope classification treats contextual grammar tokens as references
- confidence: sure

## Sharing identical helpers also shares their mutable state across patches
- where: src/gpu/wgsl/authored.ts:328 (authored)
- scenario: Make two shader patches with identical helpers declaring `var<private> count: f32;` and a helper that increments it and returns it. Each patch calls the helper once and its CPU `at` returns 1. When both voices run for one subject in the same invocation, the helper-source key makes both runners call one helper against one private variable. The second result is 2, even though either patch on its own returns 1.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: source deduplication also deduplicates private storage
- confidence: sure

## A continuous linear ramp can become a GPU jump
- where: src/gpu/wgsl/easing.ts:64 (blits_ease_points)
- scenario: Use `linear: [[0, 0], [0, 0.5], [1, 0.50000002], [1, 1]]` on a tween from 0 to 1. At progress 0.5, both GPU breakpoints pack as 0.5 and the last hit returns 1. The CPU curve is continuous and returns 0 at that exactly representable progress. The documented allowance for an existing jump does not apply because packing creates the jump.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys.ts
- size: function
- cause: distinct breakpoints collapse in the packed f32 curve
- confidence: sure

## Files read
src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 5 findings, files read: 5 -->
