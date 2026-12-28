## Closing a second panel discards the first panel’s pending pick request
- where: packages/panel/src/ui/arm.ts:78 (leave)
- scenario: Two panels share one asynchronous wireSource. Press Pick in the first while the page still reports picking off, then unmount the second before the response. The second clears the source-wide pending on, so the first button appears off and a second press sends another on. The first panel should still display the pending on and send off on its second press.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional clearing of shared request on unrelated teardown
- confidence: sure

## Another viewer’s arm report can preempt an unanswered cancel in the sidebar
- where: packages/panel/src/ui/arm.ts:105 (heard)
- scenario: With picking already acknowledged on, press Pick to send an unscoped off over a wire. Another panel’s takeover report can already be in flight, ahead of the resulting off report. Receiving that takeover clears the pending off and lights the button again, so another press sends off again. The button should continue to show the requested off until the page answers it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a mismatched on is treated as acknowledgment of off
- confidence: sure

## A pointer leaving an older panel can steal the outline from a newer hover
- where: packages/panel/src/ui/Side.tsx:25 (useOutline)
- scenario: Leave the mouse on row A in panel 1, hover row B in that panel with a pen, then move the pen onto row C in panel 2. On an asynchronous connection, panel 2 can deliver its enter before panel 1 delivers its leave. Panel 1 then resends A as a new outline command, so the page shows A while the pen is still over C. C is the latest remaining hover and should keep the outline.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts, packages/panel/src/picking.ts
- size: design
- cause: fallback command is indistinguishable from fresh hover
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/state.ts

<!-- done: 3 findings, files read: 3 -->
