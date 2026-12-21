## Subject filtering treats Turkish dotless I as dotted I
- where: packages/panel/src/ui/Panel.tsx:13 (folded)
- scenario: A mix uses the documented labelOf option to name subjects Işık and ışık. Filtering for the lowercase dotted i returns both subjects, even though neither has that letter. Uppercasing before lowercasing merges ı with I, and stripping the combining dot then gives the dotted and dotless pairs the same search key.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: locale-independent upper/lower round trip erases the Turkish distinction
- confidence: sure

## Clock buttons expose glyphs as their accessible names
- where: packages/panel/src/ui/Clock.tsx:80 (Clock)
- scenario: A screen-reader user tabs to the clock controls to hold or step a mix. The visible glyph is the button's accessible name, while the action is supplied only as a title. The names should expose the actions, including whether activating the first button holds or frees the clock.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: action text supplied only as tooltip
- confidence: sure

## The panel toggle exposes its glyph as its accessible name
- where: packages/panel/src/ui/Panel.tsx:147 (Panel)
- scenario: A screen-reader user reaches the floating panel's toggle to open it. Its name comes from ⤢, and the replacement control after opening has the same problem with ⤡. The controls should be named for opening and collapsing the panel.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: action text supplied only as tooltip
- confidence: sure

## The picked mix's grid control changes scope when the clock is held
- where: packages/panel/src/ui/Clock.tsx:177 (GridSelect)
- scenario: Put two mixes on an ungridded transport and give the picked mix its own 24/s grid. The menu shows 24/s. While free, selecting 12/s changes the picked mix's grid. Hold the clock and make the same selection. The agent writes hold.grid, which targets the transport and refuses to install 12/s over the picked mix's 24/s override. Selecting no grid while held also leaves the picked mix's override in place. The control should apply to the picked mix in both clock states.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, src/engine/mix/debug/hold.ts
- size: design
- cause: mix-scoped read paired with a transport-scoped held write
- confidence: sure

## A second mouse button can keep dragging after the primary button is released
- where: packages/panel/src/ui/place.ts:121 (usePlace)
- scenario: Begin dragging with the left mouse button, press the right button, then release the left button first. Mouse pointerup fires only when the final button is released. Moving the mouse with only the right button held keeps moving the panel because the drag checks pointerId but never checks whether the primary button is still down.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag lifetime tracks the pointer but omits its primary button state
- confidence: sure

## Floating controls can be outside the visible viewport after pinch zoom
- where: packages/panel/src/ui/place.ts:36 (viewport)
- scenario: Leave the floating panel near the right edge on a phone, then pinch zoom into the left side of the page. The fixed panel is clamped to the layout viewport via innerWidth and innerHeight, so it can be beyond the visible edge. It stays there because usePlace only listens for window resize. The clamp should follow the visual viewport's size and offset as the user zooms and pans.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: layout viewport used for visible bounds
- confidence: sure

## The grid menu can show two indistinguishable rates
- where: packages/panel/src/ui/Clock.tsx:179 (GridSelect)
- scenario: Create a mix with a 41.67 ms grid, a rounded value for 24 samples per second. gridsWith adds it next to the exact 1000/24 preset because their numbers differ. gridOption rounds both rates to 24/s, so the user sees two 24/s options that send different settings.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/time.ts
- size: function
- cause: exact comparison for options paired with rounded display labels
- confidence: sure

## The sidebar omits the documented bound indicator for finder-bounded voices
- where: packages/panel/src/ui/Side.tsx:116 (Side)
- scenario: Cue a voice using the custom finder example in site/src/pages/signal.mdx. The agent sends bounded: true and circled: false. The sidebar uses circled for the voice indicator, so the voice looks unbounded despite the panel README saying that bounded voices are marked. The indicator should expose the bound while the overlay control stays limited to drawable circles.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the drawable-circle flag also controls the bound indicator
- confidence: sure

## The history note advertises stepping when the held clock cannot step
- where: packages/panel/src/ui/Panel.tsx:219 (Notes)
- scenario: Pause a mix without a tape by setting its own rate to zero, then hold it in the panel. The agent reports canStep: false, as exercised by packages/panel/test/agent.test.ts. The step button is disabled but the note still says stepping is available while held.
- evidence: read
- severity: low
- fix:
- size: function
- cause: note derives playback capabilities from history alone
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 9 findings, files read: 5 -->
