## Closing an unrelated panel clears a pending pick request in the panels still open

- where: packages/panel/src/ui/arm.ts:78 (leave)
- scenario: Open two panels on the same asynchronous Source. Press Pick in the first, then unmount the second before the page replies. The second panel's cleanup clears the shared asked flag, so the first button reverts to showing off and a second press sends another on instead of canceling the pending pick. The pending request should survive while a panel still needs its state.
- evidence: read
- severity: medium
- size: function
- cause: teardown clears shared intent without checking for remaining followers
- confidence: sure

## A competing arm acknowledgment can make a canceled pick look active again

- where: packages/panel/src/ui/arm.ts:105 (heard)
- scenario: Panel A has received acknowledgment of its arm. Panel B, on another connection, takes over picking. Before A receives B's arming-on event, A presses Pick to send a global off. B's on event can reach A ahead of the off acknowledgment. The fallback clears A's pending off and the button shows on again. A press in that interval sends another off even though the last press already asked for off. The indicator should keep showing the pending off until the page reports that picking ended or the connection is renewed.
- evidence: read
- severity: low
- size: line
- cause: another viewer's arming-on event is treated as an off acknowledgment
- confidence: sure

## A row that stays under the pointer loses its outline when the panel changes sources

- where: packages/panel/src/ui/Side.tsx:31 (useOutline)
- scenario: Hover a subject row, then rerender the same docked Panel with a replacement Source whose synchronous opening snapshot lists the row with the same ID. React keeps the keyed row under the stationary pointer. The effect cleanup clears the old source's outline and deletes the pointer entry. The replacement source receives no outline command until the pointer leaves and reenters the row.
- evidence: read
- severity: low
- size: function
- cause: source cleanup discards hover state for rows that remain mounted
- confidence: sure

## Two presses of Circles before the page replies only toggle it once

- where: packages/panel/src/ui/Side.tsx:110 (Side)
- scenario: In a panel connected over a wire, select a mix with a circular voice and press Circles twice while its first reply is delayed. Both clicks send on because the handler only inverts the last page state. The circles end up visible even though the second press should undo the first.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/ui/state.ts
- size: design
- cause: toggle derives its next command only from acknowledged state
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/state.ts

<!-- done: 4 findings, files read: 3 -->
