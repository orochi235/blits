## Closing one panel clears another panel's unanswered pick request
- where: packages/panel/src/ui/arm.ts:78 (leave)
- scenario: Open two panels on the same wireSource. Press pick in A and unmount B before the page's reply reaches A. B's cleanup clears the shared optimistic request, so A's button reverts to off even though A still owns the pending arm. A second click meant to cancel sends another arm-on. Closing B should preserve A's pending toggle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: any viewer's departure clears source-wide pending intent
- confidence: sure

## A lost cancel prevents teardown from retrying the panel's own disarm
- where: packages/panel/src/ui/arm.ts:56 (ask)
- scenario: Arm picking through a wireSource and receive the arming acknowledgment. Press pick again while the connection drops commands, then close or collapse the panel once sends work again but before a refresh reply. The renewal test in packages/panel/test/outline.test.ts models a lost cancel with a delayed page snapshot. In this order the panel clears ownership when it sends the cancel, so neither collapse nor unmount sends a viewer-scoped disarm. The armed agent can still intercept page clicks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sending cancel clears ownership before acknowledgment
- confidence: sure

## Rapidly toggling circles twice can leave them on
- where: packages/panel/src/ui/Side.tsx:110 (Side)
- scenario: In a docked panel using wireSource with a circular voice and circles off, click circles twice before the first round-trip reply. Both clicks read the last reported off state and send on, so the overlay stays on. Two presses should return the control to off, including when the first command is still in flight.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/state.ts, packages/panel/src/ui/Panel.tsx
- size: design
- cause: toggle uses acknowledged state as its only input
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/state.ts
<!-- done: 3 findings, files read: 3 -->
