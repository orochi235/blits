# The GPU's copy of the math, and the names in an author's shader

Two entries of "Scour optimizations from the defect read of 2026-12-17": the CPU and WGSL copies of
the same math drift apart, and shader rewriting goes by token spelling, without scope. The decision
of 2026-11-02 stands: the gpu engine is a parallel evaluator, so there are two copies.

## Two copies that cannot part

The choice was between generating the WGSL from the law tables and comparing the copies over every
law. Generating it needs a third language that both the f64 and the f32 code come from, and they
differ on purpose: the shader recovers low bits, fuses, and widens edges where the CPU need not. So
the bodies stay written by hand, and three things hold them together.

1. **The shader's tables are keyed by the CPU's.** Laws by `Form`, blend modes by `FreeMode` and
   `OrderedMode`, curves by `CURVES`, waves by `WaveShape`, and folds by their rule's op. Each is a
   `Record` over the CPU's union, so an addition on the CPU fails typecheck until the shader has it or
   gives a reason it stays on the CPU. Tags and kind numbers are written into the WGSL from the CPU's
   table, not repeated.
2. **`test/gpu/twins.gpu.ts` compares every entry of those tables,** read from the tables, over edge
   inputs: rest, both ends, the edges and corners of the color cube, half turns, negative coverage, times
   before the release and a minute past it, and overshooting easings.
3. **`test/gpu-soft.test.ts` fails for a shader function, or a block of one, that no comparison ran.**
   What no input reaches is listed with its reason, and an entry something does reach fails too.

### Where the comparison runs

`test/gpu/wgsl.ts` interprets the WGSL the engine writes, and `soft-device.ts` gives it a WebGPU
device's shape, so the browser's GPU tests also run in Node, in every gate.

| Shown in Node | Shown only by `npm run test:gpu` |
| --- | --- |
| the shader parses, its types agree, and its names resolve | a driver compiles it |
| branches, constants, and f32 rounding of each operation | the accuracy of `sin`, `exp`, `pow`, and `atan2` |
| an index out of bounds, and arithmetic WGSL leaves undefined | fused or reordered operations, flushed subnormals |

## What a name in an author's shader means

Three passes each read an author's WGSL with rules of their own. `wgsl/authored.ts` now reads it
once. `meanings` gives each name its meaning by WGSL's scopes (a local, a declaration of the
helpers, or neither), and one pass writes every change from that. The body goes in a block of its own.

A name that is neither the author's nor an input, and that the kernel has for itself, is refused.
Before, `values[0]` or `frame.x` in a body compiled and read the engine's buffers.

**No prefix is reserved.** The entry proposed one for generated names, with shaders that use it
refused. Generated names are already lengthened until the author's source has none like them, which
is right for any source, so a reserved prefix would refuse shaders and fix nothing.

`test/gpu/names.gpu.ts` takes every name a generated kernel declares and gives it to an author's
helper, constant, local, parameter, struct, and field. `test/gpu-authored.test.ts` refuses each
internal one read undeclared, and keeps the reading of authored WGSL in the one module.

## Defects found

- `colorMode` and `luminosity` gave gray for a color on an edge of the gamut, as a pure green is.
  Two channels leave the gamut together there, and in f32 each one's limit failed the other's. Seen
  on a real GPU. The check now allows more than the search does.
- A pass's phase far from its base lost low bits unless the driver fused the subtraction. It is now
  written fused.
- A role of ordered colors kept a blend with negative coverage for its next member, where the CPU
  and the other blends give nothing.
- A body that declared `phase`, `lag`, or another of the kernel's parameters did not compile.
