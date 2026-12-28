## Closing one panel clears another panel's pending pick
- where: packages/panel/src/ui/arm.ts:78 (leave)
- scenario: Two panels share a wire source. A presses Pick, then B unmounts before the page's on event arrives. B clears the shared pending-on value, so A's button turns off and A's next press sends another arm-on instead of canceling the first. A should still see the pending pick and be able to cancel it.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: teardown clears source-wide pending intent without checking who owns it
- confidence: sure

## Falling back to an old hover can steal another panel's newer outline
- where: packages/panel/src/ui/Side.tsx:25 (useOutline)
- scenario: On two connected panels, a mouse and then a pen hover different rows in A. A pointer on the other client then hovers a row in B. When the pen leaves A, A resends the older mouse hover. The page treats it as a fresh enter and replaces B’s newer outline even though B’s pointer is still on its row.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts, packages/panel/src/picking.ts
- size: design
- cause: restoring a local hover is sent as a new globally ordered hover
- confidence: likely

## A takeover report can undo the pick button's pending cancel
- where: packages/panel/src/ui/arm.ts:105 (heard)
- scenario: A's pick is armed and acknowledged. B, on another connection that has yet to receive A's arm, also presses Pick. A presses Pick to cancel, but B's command reaches the page first and its takeover report reaches A while A's cancel is still in flight. The takeover report clears A's pending off and A's button shows pressed again. A's unconditional off is still on its way and will cancel B's arm. The button should keep showing the requested off until the page answers the cancel.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: unrelated arming reports can clear an unacknowledged off command
- confidence: sure

## Files read
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/state.ts
<!-- done: 3 findings, files read: 3 -->
