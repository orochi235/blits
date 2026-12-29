## The ordered compositing instructions include a layer past the stack's used entries
- where: src/gpu/wgsl/over.ts:72 (OVER_WGSL)
- scenario: Follow the instruction to lay layers `0..n` for a two-layer-capacity overlay pose whose two slots are both occupied. An inclusive traversal reads a third RGBA tuple past the pose, which can be the start of the next subject's pose in a GPU storage buffer. The header stores a layer count, so traversal ends before layer `n`, as `layStack` in `site/src/live/gpu-grid.ts` does.
- evidence: read
- severity: low
- size: line
- cause: inclusive range in the public helper's documentation
- confidence: sure

## A beginless staggered child can still contribute before its owner opens
- where: src/gpu/wgsl/timing.ts:72 (blits_clock)
- scenario: Nest an owner starting at 100 ms inside a forward-running owner. Let a named, staggered child run under the inner owner with `rate: -1` and `loop: true`, then seek the outer owner back to 50 ms while keeping its forward rate. The started child can still have a live row. Its clock is now the engine's `-Infinity` sentinel because the inner owner has yet to open at that position. CPU `shownAt` hides a beginless child on that sentinel. The stagger row only sets `NO_CLOCK` on NaN, and the shader's before-start path exempts beginless clocks, so it sends the sentinel into pass arithmetic and returns a visible take. A shader patch writing a constant 1 to a sum channel can therefore contribute while the CPU returns the rest.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts
- size: line
- cause: missing negative-infinity clock classification for beginless voices
- confidence: likely

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 2 findings, files read: 6 -->
