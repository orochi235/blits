## A wire refresh can lose the outline of a still-hovered row
- where: packages/panel/src/ui/Side.tsx:39 (useOutline)
- scenario: Hover a subject in a docked panel, then reload the inspected page while keeping the wire source and returning a snapshot with the same subject ID and row. The new agent has no outline. If renewal and the snapshot render together, the surviving row sends no pointer enter and the hook sees the same source and ID, so it never tells the new agent to outline the subject. The stationary hover should be restored as it is on source replacement.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: outline attachment keyed only by source identity
- confidence: sure

## One failed outline clear prevents teardown for the remaining pointers
- where: packages/panel/src/ui/Side.tsx:54 (useOutline)
- scenario: Hover one subject with a mouse and another with a pen, then unmount the panel or switch sources. If the first outline clear throws once, such as from the page's outline callback while the other hover is taking over, cleanup exits before clearing the second pointer. The page retains that hover and can draw it on a later frame after the panel has gone. Each pointer should get its own teardown attempt.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cleanup aborts on the first failed send
- confidence: sure

## An acknowledged toggle can expose an older lost request and trap the button
- where: packages/panel/src/ui/arm.ts:178 (heard)
- scenario: Drop a pick-on command using the same lossy wire as the delayed pick tests, then let the user's second press and its numbered off reply through. The off reply removes only the newer request. The lost on becomes the latest pending request again, so the button reads pressed although the agent is off. Every subsequent press sends another off and exposes the same stale on when the reply arrives. Circles use the same queue logic. The later answered toggle should settle the obsolete earlier intent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: acknowledged toggle leaves superseded requests pending
- confidence: sure

## Closing one panel hides its still-pending global toggle from the other panel
- where: packages/panel/src/ui/arm.ts:139 (leave)
- scenario: Open two panels on the same source with circles off, click Circles in the first, and unmount it while the numbered reply is delayed. The second panel's button immediately flips back to off even though the circles-on command is still outstanding and teardown does not cancel it. Clicking there before the reply sends another on instead of taking back the first press. An unanswered global pick-off is also discarded on departure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: viewer teardown drops requests that act on the whole source
- confidence: sure

## A failed outline transfer can leave an outline on the replacement page after unmount
- where: packages/panel/src/ui/Side.tsx:45 (useOutline)
- scenario: Switch sources while a pointer is still over a row both sources list. The replacement agent stores the hover before invoking the app's outline callback. If that callback throws once and the panel unmounts before its next render, the transfer has skipped setting the attached source and the cleanup sends no clear. The agent can draw the abandoned outline on its next frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: attachment recorded only after the fallible transfer
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/state.ts

<!-- done: 5 findings, files read: 4 -->
