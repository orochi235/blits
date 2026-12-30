## A failed outline clear aborts cleanup for every remaining pointer
- where: packages/panel/src/ui/Side.tsx:54 (useOutline)
- scenario: A mouse and hovering pen outline two rows. When the panel unmounts or changes sources, the first clear makes the page fall back to the other row, whose app-provided outline callback throws. The agent has already processed the first clear, but the cleanup loop exits before clearing the pen's row, leaving that hover registered and the page's overlay-follow loop active after the panel leaves.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown sends all pointer clears in one unguarded loop
- confidence: sure

## Closing the sender of a shared toggle hides its still-pending request from other panels
- where: packages/panel/src/ui/arm.ts:139 (leave)
- scenario: Two panels share an asynchronous source. With circles off, turn them on from the first panel and unmount it before the answer arrives. The second panel had shown circles as on and now shows them as off. If the user clicks there to take back the first press, it sends another on instead of off. The command remains in flight and should still count as the latest request across the source's panels. The same problem applies to a global pick-off sent from a panel that leaves while another panel owns the arm.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown drops shared requests along with viewer-owned arm requests
- confidence: sure

## A newer toggle acknowledgment can bring a lost older request back to the button
- where: packages/panel/src/ui/arm.ts:178 (heard)
- scenario: Use an ordered wire that drops one outgoing command, as the panel's delayed-pick test harness can. The user presses pick on and then off before any answer. If the wire drops the on and delivers the off, the agent answers off with the second request's sequence. Removing only that request puts the older on back in charge of the button even though the agent confirmed picking is off and there is no earlier command still on its way. The same sequence works for circles.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact acknowledgment removes only the matched request on an ordered connection
- confidence: sure

## A stationary row loses its outline when a wire source renews in place
- where: packages/panel/src/ui/Side.tsx:39 (useOutline)
- scenario: A mounted docked panel uses a wireSource and the mouse is over a subject row. Replace the page agent and call wireSource.refresh(), with the new agent listing the same row ID in the same position. If the renewal and snapshot are batched, the row survives the render and the pointer never enters again. The hook sees the same Source and an ID still in the list, so it sends nothing to the new agent. The row should recover its outline as it does on explicit source replacement.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: attachment identity ignores wire renewal
- confidence: sure

## The circles control overflows its sidebar in a narrow dock
- where: packages/panel/src/ui/panel.css:218 (.bp-row:has(> .bp-head))
- scenario: Narrow the DevTools dock to roughly 240 CSS pixels and open a mix with a drawable circular bound. The sidebar has at most 96 pixels before its padding, border and possible vertical scrollbar. The voices heading and circles button have a combined minimum width larger than the available space. Their flex row cannot wrap, so the end of the circles control requires horizontal scrolling inside the narrow sidebar.
- evidence: read
- severity: low
- fix:
- size: line
- cause: voices heading and control have a nonwrapping flex row
- confidence: likely

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/state.ts
<!-- done: 5 findings, files read: 4 -->
