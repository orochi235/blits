## Switching from Teal to Cycle can jump between hues during the crossfade
- where: site/src/live/examples/retheme.ts:163 (pick)
- scenario: Let Teal settle, then press Cycle. Teal's hue is about 182° and the arriving cycle crosses 2° about 43 ms into the 700 ms handoff. The role takes the short arc between the two current hues each frame, so the arc flips sides while both voices still contribute and the displayed hue jumps instead of transitioning continuously.
- evidence: read
- severity: medium
- size: function
- cause: moving incoming hue crosses the outgoing hue's antipode
- confidence: sure

## Number rules drops thumbnail selections made while WebGPU starts
- where: site/src/live/examples/number-rules.ts:349 (start)
- scenario: On a browser that takes time to acquire a WebGPU device, click the visible Last thumbnail before acquisition finishes. The button has no listener yet, and startup opens Norm(2) at line 351, so the user has to select Last again.
- evidence: read
- severity: low
- size: function
- cause: enabled buttons mount before their handlers
- confidence: sure

## The number-rule heatmap rounds halfway colors differently from its legend
- where: site/src/live/examples/number-rules.ts:162 (shadeWgsl)
- scenario: Look at a cell in the top band alone under Max. Its value is 0.7, which interpolates the green byte to 34.5. The CPU shade function used for the legend and CPU tiles rounds it to 35, but WGSL round rounds the tie to 34.
- evidence: read
- severity: low
- size: line
- cause: CPU and shader use different tie rounding
- confidence: sure

## A failed number-rule GPU setup leaves earlier grids without teardown
- where: site/src/live/examples/number-rules.ts:291 (start)
- scenario: WebGPU grid creation succeeds for the first thumbnail and then throws on a later canvas, for example when the browser cannot supply its canvas context. The demo's startup error handler removes the controls and closes the mix, but grid destruction is registered only after all thumbnail grids and the initial large grid have been created. The earlier grids' GPU buffers are never explicitly destroyed.
- evidence: read
- severity: low
- size: function
- cause: cleanup registered after fallible allocations
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 4 findings, files read: 4 -->
