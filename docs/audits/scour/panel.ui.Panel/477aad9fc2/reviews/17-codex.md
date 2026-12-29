## Entering fullscreen can cover an already-open floating panel
- where: packages/panel/src/ui/place.ts:146 (usePlace)
- scenario: Open the floating panel and then fullscreen an opaque video or app container outside the panel host. The fullscreen element enters the top layer above the panel. The panel never restacks on fullscreen changes, and even a resize only checks whether its popover is open, so its controls remain covered until fullscreen ends.
- evidence: read
- severity: medium
- fix: packages/panel/src/overlay.ts
- size: function
- cause: open popover keeps its old top-layer position
- confidence: sure

## A grid on a dropped mix is labeled as a shared transport grid
- where: packages/panel/src/ui/Clock.tsx:188 (GridSelect)
- scenario: Give one mix its own 40 ms grid on a transport with no grid, select it, then drop it from the transport without closing it. The grid remains visible and the watcher reports that it cannot be set. The disabled menu says the transport sets that grid for every mix, although 40 ms is this mix's own grid and the transport has no grid.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: grid duration mistaken for the reason editing is disabled
- confidence: sure

## The hold button stays enabled for a dropped mix whose clock cannot be held
- where: packages/panel/src/ui/Clock.tsx:107 (Clock)
- scenario: Select a mix and drop it from its transport without closing it. The mix remains in the watched registry, so the panel leaves “hold the clock” enabled. Pressing it calls the watcher, which rejects a hold on a dropped mix, and the agent sends back the same free state. The control should show that the clock cannot be held.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts, src/engine/mix/debug/watch.ts, src/types/watch.ts
- size: design
- cause: selection used as a proxy for hold availability
- confidence: sure

## The grid menu queues an invisible edit on a clock held elsewhere
- where: packages/panel/src/ui/Clock.tsx:195 (GridSelect)
- scenario: Hold an independently clocked mix from one agent and open the same mix in a panel connected to another agent. The second panel shows “held elsewhere” but lets the user change the grid. Its agent uses the normal mix setter, which queues the write on the first agent's hold. The menu snaps back to its old value, then the grid changes when the other agent frees the clock. The menu should disable the edit or make its deferred effect visible.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: grid availability ignores an external hold
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 4 findings, files read: 4 -->
