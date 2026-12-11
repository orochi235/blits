## Switching mixes on a held transport loses the forward end of the scrub range
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: Hold mix A at 900 ms, scrub back to 400 ms, then select mix B on the same transport. The agent keeps the same hold and reports 400 ms, but the panel has discarded 900 ms and now caps forward scrubbing at 400 ms. The same held transport can still seek back to 900 ms and the panel should offer it.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts, packages/panel/src/ui/state.ts
- size: design
- cause: scrub frontier follows the picked mix instead of the hold
- confidence: sure

## Right and middle mouse buttons can move the floating panel
- where: packages/panel/src/ui/place.ts:103 (usePlace)
- scenario: Press the right mouse button on the pill name or free space in the window bar and move while it is down. The panel captures that pointer, moves, and persists the new coordinates. A secondary-button gesture should leave the panel where it was. A middle-button gesture also starts a drag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: no pointer button check
- confidence: sure

## Opening the pill during a drag stops that drag
- where: packages/panel/src/ui/place.ts:100 (usePlace)
- scenario: Start dragging the pill by its name. While the pointer is still down, tab to the open button and activate it from the keyboard. The window replaces the pill and the layout effect removes the active drag listeners. Further movement by the same pointer leaves the window stranded. The existing mid-drag open and viewport-resize case in packages/panel/test/place.test.ts expects the window to keep following that pointer.
- evidence: read
- severity: low
- fix:
- size: design
- cause: drag ownership tied to the replaced pill element
- confidence: sure

## Subject rows lose their hover outline while page picking is armed
- where: packages/panel/src/ui/Side.tsx:81 (Side)
- scenario: In the floating panel, arm page picking and move the mouse onto a subject row, then move within the same row. The row sends an outline on pointer entry, but the armed page picker's capture-phase pointermove clears it on every move inside the panel. Because the row only requests its outline on entry, the subject stays unoutlined while the pointer is still hovering its row.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: function
- cause: page picking and row hover clear the same outline
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 4 findings, files read: 5 -->
