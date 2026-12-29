## Entering fullscreen can cover an already open floating panel
- where: packages/panel/src/ui/place.ts:144 (usePlace)
- scenario: Mount the panel on a page, then fullscreen an opaque canvas with `requestFullscreen()`. The canvas enters the top layer after the pill or window and covers it. Resizing during the transition calls `again`, but `enterTopLayer` finds the panel still open and leaves it below the canvas. The floating debugger should remain accessible over the fullscreen page.
- evidence: read
- severity: medium
- fix: packages/panel/src/overlay.ts
- size: function
- cause: existing popover keeps its old top-layer position on fullscreen entry
- confidence: sure

## A batched connection renewal loses the outline for the row still under the pointer
- where: packages/panel/src/ui/Panel.tsx:169 (Panel)
- scenario: A docked panel using `wireSource` has the mouse over subject 1. After the page reloads, `refresh()` emits `renewed` and the replacement page's snapshot is processed in the same React batch. The replacement has the same subject IDs and row order. React retains the hovered row, the new agent has no outline request, and the panel still tells `useOutline` it is attached to the same source with that subject listed. No outline is sent until the mouse leaves and re-enters the row.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Side.tsx
- size: function
- cause: outline attachment is keyed to source identity without a connection generation
- confidence: sure

## Two hold-button presses before the first response both ask to hold
- where: packages/panel/src/ui/Clock.tsx:110 (Clock)
- scenario: In a docked panel on a delayed wire, press the clock button to pause a free mix, then press it again before the first reading returns. Both clicks send `hold on: true` because they invert the same displayed reading. The mix stays paused after both commands arrive. The second press should take back the first.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: hold button inverts the last reading and tracks no outstanding request
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 3 findings, files read: 4 -->
