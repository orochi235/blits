## The history note promises stepping when the clock cannot step
- where: packages/panel/src/ui/Panel.tsx:219 (Notes)
- scenario: Set a mix's own rate to 0 before holding it, as in the agent's no-tape step-rate test. The agent reports canStep false and Clock disables the step button, while the note still says stepping is available while held. The note should reflect the held clock's actual capability.
- evidence: read
- severity: low
- size: line
- cause: availability inferred from history alone
- confidence: sure

## An in-flight frame clears the optimistic scrub position with an unsequenced agent
- where: packages/panel/src/ui/Clock.tsx:33 (useScrub)
- scenario: Use a message-backed source whose hold readings omit both optional seek fields. Drag from 900 ms to 100 ms while a 900 ms report from before the drag is already in transit. That report is a different object from the rendered reading, so it clears the pending seek and snaps the thumb back to 900 ms before the page answers. An unchanged pre-seek reading should leave the thumb where the user put it.
- evidence: read
- severity: low
- size: design
- cause: reading identity used as a seek acknowledgment
- confidence: sure

## A focusable host container disables floating panel dragging
- where: packages/panel/src/ui/place.ts:111 (usePlace drag)
- scenario: Render the exported floating Panel inside a host container with tabIndex={-1}, as a host can do to provide a focus target. Press the pill name or the blank window bar. The interactive-element check finds the host ancestor and returns before capturing the pointer. Only interactive elements inside the drag surface should prevent dragging.
- evidence: read
- severity: low
- size: line
- cause: interactive ancestor search crosses the drag surface
- confidence: sure

## A disarming subscriber error leaves a scheduled panel draw after teardown
- where: packages/panel/src/ui/Panel.tsx:114 (Panel subscription cleanup)
- scenario: Arm picking, let a sample queue an animation frame, and unmount while another agent subscriber throws on the resulting arming:false event, as in the agent disposal test. The disarm send throws before cancellation, so the detached panel's callback still runs and dispatches.
- evidence: read
- severity: low
- size: line
- cause: frame cancellation follows a throwing cleanup
- confidence: sure

## A touch on another subject row erases the mouse's still-active outline
- where: packages/panel/src/ui/Side.tsx:91 (Side)
- scenario: On a touchscreen laptop, leave the mouse over subject A, then tap subject B. The touch pointer enters B and replaces the hover. On touch release its pointer leaves, clearing the outline even though the mouse remains over A. A touch interaction should preserve the active mouse hover.
- evidence: read
- severity: low
- size: function
- cause: row hover conflates independent pointers
- confidence: sure

## A delayed disarm report can erase ownership of a newer pick
- where: packages/panel/src/ui/Panel.tsx:110 (Panel subscription)
- scenario: On a delayed message channel, click pick, cancel it with Escape on the page, then click pick again before the queued arming reports update the button. Both clicks send arm:true and claim ownership. When the queued arming:true, arming:false, arming:true reports arrive, the middle report deletes ownership and the last one does not restore it. Collapsing after the final report leaves picking armed, so the next click on the page is intercepted.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: uncorrelated disarm reports clear newer ownership
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 6 findings, files read: 5 -->
