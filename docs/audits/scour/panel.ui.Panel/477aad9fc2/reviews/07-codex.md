## A scaled host offsets the floating panel by the wrong amount
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Mount the floating panel inside a host with transform: scale(0.5) and transform-origin: top left. With a host left edge at 100px and a desired viewport left of 16px, measuring at CSS left 16px gives a rect left of 108px. The hook infers an origin of 92px and sets CSS left to -76px, which puts the panel at 62px. It should land at 16px and track the pointer in viewport pixels when dragged.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: translation-only conversion between containing-block and viewport coordinates
- confidence: sure

## Moving the host with page layout leaves the panel at stale viewport coordinates
- where: packages/panel/src/ui/place.ts:113 (usePlace)
- scenario: Mount the floating panel under a translated host with a fixed size, then expand an accordion immediately above the host. The fixed containing block moves while the panel size, viewport size, and scroll position stay unchanged. No subscribed event remeasures the origin, so the panel can move offscreen until the next resize or scroll.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: geometry observation tracks size and scroll but misses position-only layout changes
- confidence: sure

## An older unarmed reading can leave page picking armed after the panel closes
- where: packages/panel/src/ui/Panel.tsx:130 (Panel)
- scenario: Across a wire, the opening snapshot's mix list arrives and enables Pick before its unarmed reading arrives. Click Pick, then receive the snapshot's unarmed event with no viewer or sequence. The handler clears the just-recorded owner, even though the event predates the click. The agent next accepts the arm and its matching on event does not restore ownership. Collapsing the floating panel or unmounting a panel with a live source now sends no disarm, leaving the page's click interception active.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unversioned off events erase pending ownership and matching on events do not reconcile it
- confidence: sure

## A delayed legacy clock reading can snap the scrubber back before the seek is handled
- where: packages/panel/src/ui/Clock.tsx:38 (useScrub)
- scenario: With an older agent that omits both seek and seekAck, drag the held scrubber from 900 ms to 300 ms over an asynchronous bridge. A 900 ms reading already in flight arrives first. The delivered HoldInfo is a different object from the pre-drag reading, so observe drops the pending 300 ms position and puts the thumb back at 900 ms until the response arrives. The thumb should retain its requested position while the seek is still in flight.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: reading identity is used as evidence of command acknowledgment
- confidence: sure

## An older agent can produce a step availability note that disagrees with the button
- where: packages/panel/src/ui/Panel.tsx:250 (Notes)
- scenario: Hold a mix without history before its first sync through an agent that omits canStep. The note says stepping is available because the state is held, while Clock disables Step because the engine has no finite time to advance from. The note should use the same availability check.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Clock.tsx
- size: function
- cause: fallback step predicates check different clock conditions
- confidence: sure

## Leaving a row with one pointer can clear a different pointer's outline
- where: packages/panel/src/ui/Side.tsx:97 (Side)
- scenario: On a pen-enabled computer, leave the mouse over subject A, then hover the pen over subject B. The page outlines B. Move the mouse out of A while keeping the pen on B. The mouse leave clears the viewer's single hover entry and removes B's outline, though the pointer that established it is still over B.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the active hover has no pointer or row identity
- confidence: sure

## One panel can clear an outline established by another connection
- where: packages/panel/src/ui/Side.tsx:8 (hoverOn)
- scenario: Connect two panels to one agent using separate wireSource instances, as in the separate-connection picking setup in packages/panel/test/outline.test.ts. Hover a row in the first panel, then a row in the second panel. Unmount the first while the second still hovers. The first source's cleanup sends outline null, clearing the shared page outline set by the second panel.
- evidence: read
- severity: low
- fix: packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: outline arbitration is keyed by local source while the outline is shared by the agent
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts

<!-- done: 7 findings, files read: 6 -->
