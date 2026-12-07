## Changing the viewport during a drag uses obsolete movement bounds
- where: packages/panel/src/ui/place.ts:104 (usePlace)
- scenario: Start dragging the floating panel, widen the browser window without releasing the pointer, then drag into the newly available space. The pointer listener continues to clamp to the width from pointer-down, so the panel stops at the old edge until the next drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag listener captures the initial viewport and size
- confidence: sure

## Removing the drag surface can leave dragging stuck
- where: packages/panel/src/ui/place.ts:107 (usePlace)
- scenario: Begin dragging an open floating panel, then switch its host to docked mode or collapse it with a second pointer while the first is still down. When the drag surface is removed, lost capture is dispatched to the document for the disconnected capture target. The listener on the old surface misses it, leaving the pointer ID set and preventing dragging when the floating surface returns.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup depends on an event reaching the original surface
- confidence: sure

## A reading from another viewer can be mistaken for the current seek's reply
- where: packages/panel/src/ui/Clock.tsx:30 (useScrub)
- scenario: Open two viewers of the same agent, both having last seen seek 0. Viewer A seeks to 300 and viewer B seeks to 600 before either receives an update. Both send sequence 1. When the agent's response to A reaches B before its own command is handled, B treats 300 as the answer to its seek and snaps there even though 600 is still pending.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: seek sequence numbers collide across viewers
- confidence: sure

## A selected mix can be shown with the previous mix's clock
- where: packages/panel/src/ui/Panel.tsx:52 (Panel)
- scenario: In DevTools, select a different mix while the previous mix is held. The picked event updates the mix directly, but the hold event is deferred to the next animation frame. If the new hold reading is still in transit, the new mix can render with enabled step, rate and scrub controls and the old mix's time and range. Those controls send commands to the new selection.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/state.ts
- size: function
- cause: pick and clock changes have separate dispatch schedules with no invalidation
- confidence: sure

## A long mix name can push the pill's open button off screen
- where: packages/panel/src/ui/Panel.tsx:85 (Panel)
- scenario: Mount the panel with one mix whose name is a long unbroken label, or open the collapsed pill on a narrow viewport. The pill's nonwrapping name and controls can exceed the viewport width. Placement clamps the oversized pill to the left edge, leaving the open button outside the viewport with no way to drag the pill left to reach it.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: unbounded nonwrapping name in the collapsed layout
- confidence: sure

## Case-insensitive filtering misses Greek final sigma
- where: packages/panel/src/ui/Panel.tsx:25 (Panel)
- scenario: A subject is labeled ΟΣ and the user searches for Σ or σ. Lowercasing the label produces ος, while lowercasing the query produces σ, so the case-insensitive filter hides a subject whose label contains the requested letter.
- evidence: read
- severity: low
- fix:
- size: line
- cause: contextual lowercase used for substring case folding
- confidence: sure

## A touch drag of the floating panel can turn into page scrolling
- where: packages/panel/src/ui/place.ts:101 (usePlace)
- scenario: On a touch screen, drag the pill or window title bar vertically over a scrollable page. The drag takes pointer capture, but the surfaces leave touch panning enabled. The browser can claim the gesture for scrolling and send pointercancel, ending the panel drag before it reaches the intended position.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: drag surfaces allow native touch panning
- confidence: sure

## An unanswered seek can survive replacement of the page behind a wire source
- where: packages/panel/src/ui/Clock.tsx:26 (useScrub)
- scenario: Keep a docked Panel mounted on a wireSource, move its scrubber, and replace the remote agent before the seek is acknowledged. Refresh the source and hold a mix on the new page. The new agent starts at seek 0, but the still-mounted scrubber keeps displaying the previous page's requested time, clamped into the new range, until enough seeks are acknowledged or the user issues another seek.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts, packages/panel/src/protocol.ts
- size: design
- cause: pending seeks are scoped to the source object, which can outlive the remote agent
- confidence: sure

## Picking a new subject can leave the previous subject's weights visible
- where: packages/panel/src/ui/state.ts:46 (reduce)
- scenario: Over a wire, pick a second subject with very different voice weights. If the picked event is rendered before the voices event arrives, the new subject is highlighted and the old samples are cleared but the sidebar still shows the first subject's weights. On a mix change the old mix's voice and mark lists can likewise be shown under the new mix until their events arrive.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pick changes retain dependent voice and mark data
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 9 findings, files read: 5 -->
