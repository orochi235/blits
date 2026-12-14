## One viewer can clear another viewer’s active subject outline
- where: packages/panel/src/ui/Side.tsx:16 (useOutline)
- scenario: Mount two panels on the same source, as in the two-viewer scrub test. Hover a subject in the first panel, then hover a subject in the second panel with another pointer or dispatch a collapse or unmount of the first panel while the second still owns the outline. The first panel still remembers its own outline and sends a global clear on cleanup, erasing the second panel’s outline until its pointer re-enters a row.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: outline clears carry no viewer identity
- confidence: sure

## Collapsing a clamped window loses the pill’s saved position
- where: packages/panel/src/ui/place.ts:94 (usePlace)
- scenario: Drag the pill to the bottom right and open it. The larger window is clamped inward while the saved position still points to the pill’s corner. Collapse it and the window’s clamped coordinates overwrite the saved position. The pill reappears at the inward window coordinates instead of returning to the position where it was placed. The same loss occurs when toggling while the viewport is temporarily smaller.
- evidence: read
- severity: low
- fix:
- size: line
- cause: toggling persists the projected position
- confidence: sure

## A lost seek leaves the scrubber pinned to a time the page never reached
- where: packages/panel/src/ui/Clock.tsx:34 (useScrub)
- scenario: In DevTools, drag the range while its runtime port is temporarily disconnected. The link can silently drop the command. On reconnect to the same held mix, the agent sends its previous acknowledgment and keeps sending ordinary held readings. The panel retains the unacknowledgeable optimistic value indefinitely, so the scrub thumb and clock disagree even after the connection has recovered.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx, apps/devtools/src/link.ts, apps/devtools/src/panel.tsx
- size: design
- cause: pending seek has no recovery after delivery loss
- confidence: sure

## Switching mixes on one held transport loses the far end of the scrub range
- where: packages/panel/src/ui/Panel.tsx:61 (Panel)
- scenario: Hold one of two mixes on a shared transport at 10 s, scrub to 6 s, then select the other mix. The agent keeps the same hold because it owns both mixes, but the panel resets its frontier to 6 s. The range no longer permits returning to the 10 s point on that same clock.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: frontier lifetime is keyed to mix selection
- confidence: sure

## History shorter than half a second is displayed as zero seconds
- where: packages/panel/src/ui/Panel.tsx:170 (Notes)
- scenario: Mount the panel with 400 ms of history or pick a mix configured with 400 ms and a tape. The note says “history: 0 s” even though the scrubber can reach back into the retained 400 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: history duration is rounded to whole seconds
- confidence: sure

## Moving within a hovered subject row clears its outline while page picking is armed
- where: packages/panel/src/ui/Side.tsx:81 (Side)
- scenario: In the floating panel, arm page picking and move onto a DOM subject’s row. The row requests its outline on pointer enter. Moving again within the same row runs the agent’s capture-phase pointermove handler, which clears outlines over the panel. The row sends nothing until the pointer leaves and re-enters, so the subject no longer stays outlined while its row is hovered.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: function
- cause: page picking and row hover overwrite the same outline
- confidence: sure

## Case-insensitive subject filtering misses common German labels
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: A mix’s documented labelOf callback returns “Straße”. Searching for “STRASSE”, its conventional all-caps spelling, produces no match. The filter lowercases the query to “strasse” and the label to “straße” without folding the sharp S.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lowercasing is used as Unicode case folding
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 7 findings, files read: 5 -->
