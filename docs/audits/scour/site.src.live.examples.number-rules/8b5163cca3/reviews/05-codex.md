## Number rules can leave WebGPU grids allocated when setup fails
- where: site/src/live/examples/number-rules.ts:291 (start)
- scenario: A browser provides WebGPU and creates the first thumbnail grids, but a later canvas refuses its WebGPU context. The throw exits the thumbnail map before cleanup is registered. The earlier canvases are removed by the demo scope, but their grids never unconfigure or destroy their GPU buffers. Each completed grid should be registered for teardown as soon as it is created.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: cleanup registered after fallible setup
- confidence: sure

## The disc's numeric color can differ between CPU and WebGPU
- where: site/src/live/examples/number-rules.ts:152 (shadeWgsl)
- scenario: Look at a max tile pixel inside the disc. Its value 0.9 gives palette position 2.25, where the red component is 160.5. CPU Math.round (also used for the legend) gives 161, while WGSL round breaks this tie toward even and gives 160. The same value should use the same palette color in both renderers.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: different rounding rules at half-byte palette values
- confidence: sure

## Auto burst scheduling is hidden inside the particle patch
- where: site/src/live/examples/burst.ts:35 (flying)
- scenario: Inspect Auto as its second round starts 1,400 ms into the loop. Every spark shares the voice's undelayed start, and the patch computes each group's start and wrap from its round number. The debugger sees the single undelayed pass with no per-subject timing for those starts. CLAUDE.md requires demo ordering to use blits timing, as the looping stagger in the hit-flash example does.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: per-round delay and wrapping encoded inside the patch
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 3 findings, files read: 4 -->
