## Switching directly between mixes can carry the old clock's scrub limit forward
- where: packages/panel/src/ui/Panel.tsx:48 (Panel)
- scenario: A Source reports a held mix at 10,000 ms, then picks a different mix whose held clock is at 500 ms without an intervening free reading. The slider extends to 10,000 ms on the new mix, although the panel has only observed its clock reach 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frontier scoped to the source instead of the selected clock
- confidence: sure

## The clock controls can send commands for the new mix using the old mix's hold state
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: In DevTools, switch from held mix A to unrelated running mix B. The pick is dispatched immediately, while B's free clock reading is deferred to an animation frame. If the hold button is used in that intervening render, it shows Resume and sends hold off to B instead of letting the user hold B. Step and rate are also presented as enabled against the free clock.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/state.ts
- size: function
- cause: pick updates independently of its clock
- confidence: sure

## Two viewers can acknowledge each other's pending seek
- where: packages/panel/src/ui/Clock.tsx:36 (useScrub)
- scenario: Two panels observing the same agent both last saw seek 0. With message latency, both send seek 1 to different positions before either sees an answer. The first reply makes the other panel abandon its optimistic thumb position and jump to the first panel's request while its own request is still in flight.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: independent panels issue colliding acknowledgement numbers
- confidence: sure

## A drag can leave future drags disabled when its surface is removed
- where: packages/panel/src/ui/place.ts:107 (usePlace)
- scenario: Start dragging the floating panel, then collapse it by keyboard or switch the mounted Panel to docked mode before releasing. Removing the capture target can dispatch lostpointercapture at the document, so the old node's listeners miss it. The hook still holds the old pointer ID and ignores subsequent drags even after the floating window returns.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag cleanup is bound only to events on the captured node
- confidence: sure

## A viewport resize during drag saves coordinates clamped to the old viewport
- where: packages/panel/src/ui/place.ts:104 (usePlace)
- scenario: Start dragging beside the right edge, widen the window while the pointer is down, then drag into the new space. The handler keeps clamping against the original width, so the panel stops at the old edge and persists that position. The same stale clamp applies if the panel's measured size changes during the drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: native drag listener closes over the initial move function
- confidence: sure

## Long mix names can put the collapsed panel's Open button offscreen
- where: packages/panel/src/ui/Panel.tsx:85 (Panel)
- scenario: On a narrow viewport, pick a mix with a long descriptive name and collapse the window. The unwrapped name and one-line pill can exceed the viewport width. Placement clamps the pill to x=0 and the Open button can remain to the right of the visible viewport, leaving no usable control to reopen the window.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: unbounded pill name width
- confidence: sure

## Frame step stays enabled when the mix's own rate makes it impossible
- where: packages/panel/src/ui/Clock.tsx:78 (Clock)
- scenario: Sync a mix, set its own rate to 0, then hold it in the panel. The step button is enabled because the clock has a finite reading, but hold.step throws when the clock cannot reach a later mix time. The agent swallows the error and the click produces no movement or feedback.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: step availability inferred from clock initialization alone
- confidence: sure

## Touch browsers can scroll the page instead of moving the floating panel
- where: packages/panel/src/ui/place.ts:95 (usePlace)
- scenario: On a scrollable page, drag the pill or title bar vertically with one finger. The drag surfaces leave touch-action at auto, so the browser can take the gesture for scrolling and send pointercancel even though the panel captured the pointer.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: drag surfaces allow browser panning
- confidence: sure

## The subject filter misses Greek labels with a final sigma
- where: packages/panel/src/ui/Panel.tsx:25 (Panel)
- scenario: A subject is labeled ΚΟΣΜΟΣ. Filtering for the single uppercase letter Σ should find the label's final sigma, but the filter lowercases the label to κόσμος and the query to σ, which does not match ς. The subject disappears despite containing the queried letter.
- evidence: read
- severity: low
- fix:
- size: line
- cause: context-sensitive lowercasing used as case folding
- confidence: sure

## Host links in the floating title bar are treated as drag handles
- where: packages/panel/src/ui/place.ts:97 (usePlace)
- scenario: Pass a help link in the public Panel bar prop and click it in a floating panel. Pointer capture redirects the pointerup and resulting click to the bar, so the link does not navigate. Only buttons, selects and inputs are excluded from dragging.
- evidence: read
- severity: low
- fix:
- size: line
- cause: drag exclusion omits links and other interactive elements
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 10 findings, files read: 5 -->
