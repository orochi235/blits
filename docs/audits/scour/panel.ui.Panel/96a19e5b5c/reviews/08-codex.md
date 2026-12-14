## Switching between mixes on the held transport loses the scrub bar's forward range
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: Hold mix A at 1 s, scrub to 0.5 s, then pick mix B on the same transport. The agent keeps the same hold when B belongs to it, but Panel resets the frontier and rebuilds it from 0.5 s. The slider loses the ability to return to 1 s, even after switching back to A. If the seek landed at the earliest reachable time, the slider becomes disabled.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/state.ts, packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: scrub frontier scoped to selection instead of the hold
- confidence: sure

## The subject filter misses uppercase spellings of German labels with sharp S
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: A subject is labeled Straße. Searching for STRASSE hides it because the filter compares straße with strasse, though STRASSE is an ordinary uppercase spelling of Straße.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: lowercasing used in place of full case folding
- confidence: sure

## Secondary mouse buttons move the floating panel
- where: packages/panel/src/ui/place.ts:103 (usePlace)
- scenario: Press the right mouse button on the pill or an empty part of the window's top bar and move the mouse before releasing. The handler captures the pointer, moves the panel and persists its new position. A secondary-button press should leave the panel where it was.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: drag starts without checking the initiating button
- confidence: sure

## Collapsing the window hides the armed picker while it still intercepts page clicks
- where: packages/panel/src/ui/Panel.tsx:138 (Panel)
- scenario: Open the floating panel, press ◎ pick, then collapse the window. The pill hides the active pick control and collapse sends no disarm command. The next click on an ordinary page button outside the pill is prevented and consumed by the picker's document listener, even when the button belongs to no mix.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: collapsing hides the picker without ending its active mode
- confidence: sure

## A hovered row's outline stays at the subject's old position as it animates
- where: packages/panel/src/ui/Side.tsx:81 (Side)
- scenario: Hover a subject row for an animated DOM element and leave the pointer on that row while the mix plays. The enter handler sends one outline command, and the agent reads one bounding rectangle into a fixed-position box. When the element moves, the box keeps highlighting the original screen coordinates until the pointer leaves and reenters.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/picking.ts
- size: design
- cause: hover sends a one-time geometry update
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 5 findings, files read: 5 -->
