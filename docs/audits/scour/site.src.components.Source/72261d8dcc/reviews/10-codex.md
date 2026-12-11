## The debug panel preference goes stale when Back restores a page
- where: site/src/components/DebugPanel.astro:6 (component script)
- scenario: Open the debugging guide without a panel query parameter, follow its link to the scrubbing guide with the remembered panel enabled, then navigate to a page with `?panel=off` and go Back. If the browser restores the scrubbing guide from the back-forward cache, its DOM and mounted panel are restored with it. The script never rereads storage, so this URL with no override still shows the panel after it was turned off. The reverse sequence restores a page without the panel after it was enabled.
- evidence: read
- severity: low
- size: function
- cause: preference read only at module evaluation
- confidence: sure

## Changing the demo file carries a manual pause into the replacement demo
- where: site/src/components/Live.tsx:40 (Live)
- scenario: Use the same mounted component to switch from `guides/frame-loop.ts` to `guides/in-order.ts`, as the component tests do for file changes. With reduced motion off, press Pause before switching. The old file stops, but its `paused` state and the stage's `data-held` attribute survive. The replacement starts held and shows Play, even though no one paused it. The component resets the per-file Play request when changing files but leaves this other playback decision behind.
- evidence: read
- severity: low
- size: function
- cause: pause state survives file changes
- confidence: sure

## A relative directory import can display a sibling file instead of its index
- where: site/src/components/sourceFiles.ts:32 (resolve)
- scenario: Extend the existing tested `import './widgets/'` case with a sibling `widgets.ts`, while keeping the existing `widgets/index.tsx`. The explicit trailing slash imports the directory entry. The resolver drops the trailing slash and tests `widgets.ts` first, so Source shows the unrelated sibling and misses the index and its dependencies.
- evidence: read
- severity: low
- size: line
- cause: directory suffix lost during normalization
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 3 findings, files read: 7 -->
