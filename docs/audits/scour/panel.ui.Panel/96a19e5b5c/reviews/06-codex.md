## Collapsing a clamped window overwrites the pill's saved position
- where: packages/panel/src/ui/place.ts:94 (usePlace)
- scenario: Drag the pill to the right edge of a desktop viewport, open it, then collapse it without dragging. The wider window is temporarily clamped farther left, but collapse saves that clamped window coordinate as the pill's new position. The pill jumps left and stays there across reloads instead of returning to where it was dragged.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts
- size: line
- cause: open toggle saves display coordinates over the stored anchor
- confidence: sure

## Switching mixes on a held transport loses the scrub bar's return point
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: Hold one of two mixes on the same transport at 900 ms, scrub it back to 300 ms, then select the other mix. The agent retains the same transport hold, but the panel throws away the 900 ms frontier and sets the slider maximum to 300 ms from the next hold reading. The slider can no longer return to 900 ms even though the hold and its future history survived the selection.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: scrub frontier tied to mix identity instead of hold identity
- confidence: sure

## The case-insensitive subject filter misses ordinary Turkish place names
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: A subject is labeled “İzmir” and the user types “izmir”. Default lowercasing puts a combining dot after the first i in the label, so the lowercase query fails the substring test even though it spells the same name in Turkish.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: locale-independent fold with a literal substring comparison
- confidence: sure

## A secondary mouse button starts a panel drag
- where: packages/panel/src/ui/place.ts:103 (usePlace drag)
- scenario: Press the right mouse button over the floating bar's blank area, then move the pointer before releasing. The bar captures that pointer and saves the new position on each move. A context-menu gesture can therefore relocate the panel and persist the move.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/place.ts
- size: line
- cause: pointer capture starts without checking the pressed button
- confidence: sure

## Removing the panel while picking leaves the page's next click intercepted
- where: packages/panel/src/ui/Panel.tsx:81 (Panel subscription cleanup)
- scenario: A host renders the exported docked Panel with a longer-lived agent, clicks “pick”, and hides the tab by unmounting the Panel while retaining the agent for reopening. The panel only unsubscribes. The agent's capture listeners stay armed, so the next click on the inspected page is prevented and its propagation stopped even though the picker UI is gone.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: viewer cleanup does not cancel its armed page picker
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 5 findings, files read: 5 -->
