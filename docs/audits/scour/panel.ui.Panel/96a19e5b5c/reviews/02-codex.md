## Clock controls briefly target the new mix with the old mix's hold state
- where: packages/panel/src/ui/Panel.tsx:47 (Panel)
- scenario: Switch from a held mix to one on a different clock. The agent frees the old clock and publishes the new pick and free reading, but the panel renders the pick immediately and waits for requestAnimationFrame to apply the free reading. During that gap the new mix can appear held and a click on its hold button sends a release instead of acquiring the clock.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/state.ts
- size: function
- cause: pick and clock state are applied on different schedules
- confidence: sure

## Removing the capture target during a drag can disable subsequent drags
- where: packages/panel/src/ui/place.ts:107 (usePlace)
- scenario: Start dragging the open window by its bar, then activate the focused collapse button from the keyboard while the pointer is still down. The captured bar is removed. Losing capture after removal can dispatch lostpointercapture at the document, so the detached bar's handlers never clear the active pointer ID. The pill then ignores pointer-downs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag cleanup depends on events on a node that can be detached
- confidence: sure

## Opening the pill while it is being dragged can collapse the window again
- where: packages/panel/src/ui/place.ts:103 (usePlace)
- scenario: Focus the pill's open button, start dragging its background with the mouse, then press Enter before releasing the mouse. React reuses the root div as the window. The next captured move calls move with the closed state saved at pointer-down and collapses the window again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: active drag owns the initial open state
- confidence: sure

## Resizing during a drag can save a position behind the pointer
- where: packages/panel/src/ui/place.ts:104 (usePlace)
- scenario: Begin dragging in a narrow window, widen the viewport while the pointer is down, then drag the panel into the newly available space. The drag listener uses the original viewport's bounds and saves the old edge as the final position. The panel should follow the pointer into the new space.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag listener captures stale placement bounds
- confidence: sure

## Dragging the panel on a scrollable touch screen can scroll the page and cancel the drag
- where: packages/panel/src/ui/Panel.tsx:83 (Panel)
- scenario: On a phone with a vertically scrollable page, drag the pill or open window upward by its drag surface. The surface allows native touch panning, so the browser can take over the gesture, scroll the page, and cancel the captured pointer while the panel is still near its starting point.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: drag surfaces allow browser touch panning
- confidence: sure

## Drag capture can swallow clicks on links supplied by the host
- where: packages/panel/src/ui/place.ts:97 (usePlace)
- scenario: Pass an anchor as the floating panel's bar content and click it with a mouse. The bar treats pointer-down as a drag and captures the pointer. The click associated with the captured pointer-up targets the bar, so the anchor does not navigate.
- evidence: read
- severity: low
- fix:
- size: line
- cause: drag exclusion omits anchors
- confidence: sure

## A long mix name can push the pill's open button off-screen
- where: packages/panel/src/ui/Panel.tsx:85 (Panel)
- scenario: On a narrow phone, mount the closed panel with a sole mix whose descriptive name is wider than the viewport. The nonwrapping name and the rest of the pill make the pill wider than the viewport. Placement pins its left edge to zero, leaving the open button beyond the right edge with no horizontal drag range to reach it.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: function
- cause: unbounded name width in the floating pill
- confidence: sure

## A held mix paused by its own rate has an enabled step button that does nothing
- where: packages/panel/src/ui/Clock.tsx:78 (Clock)
- scenario: Set a synced mix's own rate to zero before holding it, then click step. The panel enables the button because the held time is finite, but the hold cannot find a host time for the requested advance and throws. The agent swallows the error and replies with the same time, giving no indication of why the step failed.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: function
- cause: finite current time is used as the sole step capability check
- confidence: sure

## Switching sources can send an outline clear to the newly attached page
- where: packages/panel/src/ui/Side.tsx:22 (useOutline)
- scenario: Hover a subject in source A and switch the mounted panel to source B, which has different subject IDs. Cleanup clears A's outline, but leaves its hovered ID in state. When the new subject list arrives, the visibility effect sends an extra outline clear to B, erasing an outline that B's active page picker drew.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hovered state survives its source's cleanup
- confidence: sure

## Subject filtering misses canonically equivalent labels
- where: packages/panel/src/ui/Panel.tsx:25 (Panel)
- scenario: A subject has the label “Cafe” followed by U+0301, and the user types “Café” with U+00E9. The visually identical search hides the row because lowercasing preserves the different Unicode representations.
- evidence: read
- severity: low
- fix:
- size: line
- cause: substring comparison skips Unicode normalization
- confidence: sure

## Two panels can mistake one panel's seek acknowledgement for the other's
- where: packages/panel/src/ui/Clock.tsx:28 (useScrub)
- scenario: Mount two panels against the same delayed source, with both showing seek counter 0. Seek to 600 ms in one panel and then to 200 ms in the other before either sees a reply. Both send sequence 1. If the first reply is drawn before the second arrives, the second panel accepts it as acknowledgement of its own seek and snaps back to 600 ms while its 200 ms command is still pending.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: a panel-local sequence is treated as a shared acknowledgement ID
- confidence: sure

## A previously acknowledged seek can reappear after the page reconnects
- where: packages/panel/src/ui/Clock.tsx:25 (useScrub)
- scenario: Use a wire source, seek to 300 ms, and let the agent acknowledge it. Reconnect the same source object to a fresh agent and hold a mix at 900 ms. The new agent's seek counter starts at 0. The stored request becomes apparently pending again, and the bar shows the old 300 ms position despite the new clock being at 900 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: acknowledged optimistic seek remains stored
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 12 findings, files read: 5 -->
