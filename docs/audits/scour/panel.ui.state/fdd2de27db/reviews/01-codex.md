## Closing the panel after a lost cancel can leave its own pick armed
- where: packages/panel/src/ui/arm.ts:56 (ask)
- scenario: Arm picking through a wire, let the page take it, then press Pick again while the connection drops the cancel. Unmount once commands can reach the same page again, before the renewed snapshot reaches the panel. Cancel already cleared ownership, so leave sends no viewer-scoped off. Picking stays armed and its capture listener can consume the next page click after the panel is gone.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: Sending an off discards ownership before the page confirms it.
- confidence: sure

## Closing an unrelated panel clears the pending Pick button state
- where: packages/panel/src/ui/arm.ts:78 (leave)
- scenario: Open two panels sharing one wire source. Press Pick in A, then unmount B before the arm acknowledgment arrives. B clears the shared optimistic state even though disarm correctly leaves A's arm alone. A shows Pick as off again, and another press sends an arm instead of canceling the first.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: Leaving clears the shared request without checking who made it.
- confidence: sure

## A different viewer's arm event can undo a pending cancel in the UI
- where: packages/panel/src/ui/arm.ts:105 (heard)
- scenario: A sees its own pick armed. B takes it over on the page, but the event naming B is still in flight when A presses Pick to cancel. B's on event reaches A before the off response. A clears the pending cancel and shows Pick as on, so pressing again in that interval sends another off instead of arming again.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: An unrelated on event is treated as an answer to an off request.
- confidence: sure

## A pointer leaving one panel can put an older hover ahead of a newer panel hover
- where: packages/panel/src/ui/Side.tsx:25 (useOutline)
- scenario: With two pens hovering separate rows in panel A, move a mouse onto a row in panel B. Move the newer pen off A while the other pen and mouse stay put. A sends its older fallback as a fresh outline and takes precedence over B, whose mouse is still over the most recently entered row.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/picking.ts
- size: design
- cause: A restored hover and a fresh row entry both promote the viewer.
- confidence: sure

## A rapid rearm loses teardown ownership with an older agent
- where: packages/panel/src/ui/arm.ts:100 (heard)
- scenario: Through a wire to an older agent that omits viewer and seq, press Pick three times before the page answers. The commands arm, cancel, then arm again. The first unlabeled on consumes the pending latest request, the first unlabeled off clears ownership, and the final unlabeled on cannot restore it. Pick shows as on, but collapsing or unmounting the panel sends no off and leaves the page armed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Untagged responses to earlier commands settle the newest arm.
- confidence: sure

## Files read
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/state.ts

<!-- done: 5 findings, files read: 3 -->
