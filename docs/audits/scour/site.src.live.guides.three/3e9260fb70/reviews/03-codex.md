## The React demo cards cannot be hovered or clicked with a pointer
- where: site/src/live/guides/react-stage.tsx:191 (Card)
- scenario: Open the From React guide and point at or click a card. The button uses the shared `.card` class, which has `pointer-events: none` in `site/src/styles/examples.css` imported by the page layout. The React guide's cursor rule does not restore pointer events, and its wrapper has no handlers. The pointer misses the button, so the hover raise and click lift never start. Keyboard activation still works.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-react.css
- size: line
- cause: interactive button uses a pointer-transparent visual class
- confidence: sure

## The breathing switch falls out of sync when the panel replays a recorded stop
- where: site/src/live/guides/react-stage.tsx:271 (BreatheSwitch)
- scenario: Stop breathing, then hold the clock in the debug panel and seek to just before the stop. The seek restores the voice and changes the button to Stop breathing. Advance through the recorded stop with the panel's step button or a positive hold rate. Forward sync replays the fade without emitting a seek notification, so the cards stop breathing while the button still says Stop breathing. The first click after release only unmounts the already-stopped effect.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: switch observes explicit seeks only
- confidence: sure

## Resizing the paused Three.js demo leaves the hover cursor on the old hit
- where: site/src/live/guides/three.ts:247 (demo setup)
- scenario: Pause the demo, put the pointer over a mesh so the cursor changes, then resize the viewport with the keyboard while the pointer stays inside the canvas. The resize redraw changes the projection and can move the mesh away from the pointer. The debug pick uses the new projection, but the pointer cursor stays on because only the running frame callback and pointer events run the hover check.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: resize redraw omits hover hit testing
- confidence: sure

## Returning focus to the Three.js demo loses a stationary hover
- where: site/src/live/guides/three.ts:177 (window focus handlers)
- scenario: Hover the center of a mesh, switch windows with the keyboard, then switch back without moving the mouse. Blur clears the cached pointer and starts the glow fade. Focus resumes the animation with no pointer position, so even when a mesh is under the mouse, subsequent frames cannot restore the glow or cursor until the mouse moves.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: focus restores animation without restoring hover tracking
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 4 findings, files read: 7 -->
