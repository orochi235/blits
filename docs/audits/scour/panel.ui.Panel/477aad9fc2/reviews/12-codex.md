## A wire renewal can carry an old clock's scrub frontier into the new page
- where: packages/panel/src/ui/Panel.tsx:119 (Panel)
- scenario: Hold a mix at 60 seconds, then reload the inspected page and reconnect to an older agent that omits frontier. If the new page picks the same numeric mix ID and its clock is held again before a free reading is delivered, the panel keeps the old 60-second slider maximum. The new hold should build its range from readings on the renewed connection.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: renewal clears pending seek but preserves the prior snapshot accumulator
- confidence: likely

## A failed source subscription leaves the panel's arm listener registered
- where: packages/panel/src/ui/Panel.tsx:91 (Panel)
- scenario: Select a mix through an agent, then mount another Panel over that same agent after the mix's labelOf callback starts throwing. The agent's opening snapshot calls subjectList and subscribe throws. Panel has already registered its follow listener, and the effect never returns its cleanup, so the live source retains the failed panel and still calls its dispatch on later arm changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: effect acquires a listener before a fallible subscription without rollback
- confidence: sure

## The picked mix's grid menu can change other mixes when the clock is held
- where: packages/panel/src/ui/Clock.tsx:182 (GridSelect)
- scenario: Put two mixes on a transport with a shared 100 ms grid and no member overrides. Pick one and select 12/s. While free, the command tries a member override and the shared grid stays at 100 ms. While held, the same control instead writes the transport grid and retimes both mixes, including the unpicked one. The control presents both operations as an edit to the picked mix's grid.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: one grid control hides different write scopes
- confidence: sure

## A newer panel offers grid edits for older mixes that cannot accept them
- where: packages/panel/src/ui/Clock.tsx:180 (GridSelect)
- scenario: Open the panel on a free mix from a release before grids. The current agent reports grid 0 for the old mix, so the selector offers every rate and sends the user's choice. The agent's free-clock grid path requires a grid property on the mix and ignores the command, so the menu jumps back to “no grid”. The menu should be disabled for that mix.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: a readable default grid is treated as proof of write support
- confidence: sure

## The fixed-position fallback misplaces panels inside scaled hosts
- where: packages/panel/src/ui/place.ts:83 (originOf)
- scenario: In a browser without popovers, mount Panel inside an ancestor with transform-origin 0 0 and transform scale(2). A requested left of 16 px renders at 32 px, which originOf mistakes for a 16 px containing-block offset. Its correction moves the panel to 0 px, and another measurement can move it back to 32 px. The viewport position should stay at 16 px.
- evidence: read
- severity: low
- fix:
- size: design
- cause: fallback subtracts a CSS coordinate from a scaled viewport coordinate
- confidence: sure

## The floating pill and toolbar block pinch zoom that starts on their controls
- where: packages/panel/src/ui/panel.css:37 (.bp-pill), packages/panel/src/ui/panel.css:63 (.bp-bar)
- scenario: On a touch page with zoom enabled, begin a pinch on the pill's time and scrub control, or on two controls in the open bar. Both surfaces declare touch-action none, so the browser cannot start pinch zoom even where the drag handler explicitly ignores controls. Pinching over those controls should still zoom the page.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/place.ts
- size: function
- cause: drag surfaces suppress every touch gesture across their controls
- confidence: sure

## A mobile keyboard can cover the floating panel's scrollable results
- where: packages/panel/src/ui/panel.css:48 (.bp-window)
- scenario: On a phone whose keyboard resizes only the visual viewport, open the 420 px window and focus the subject search. With less than 420 px visible, 100dvh can still reflect the viewport before the keyboard opened. Placement can move the window but never reduces its height. The sidebar still scrolls to the bottom of its full-height pane, so the last search results can remain behind the keyboard even at the scroll limit.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts
- size: function
- cause: window height uses the layout viewport while placement uses the visual viewport
- confidence: likely

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/panel.css
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 7 findings, files read: 5 -->
