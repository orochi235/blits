## The report exposes only fragments of its text to assistive technology during playback
- where: site/src/live/guides/in-order.ts:44 (typed)
- scenario: Pause the report halfway through a heading or scrub to the beginning. The visible span contains only the typed prefix and the span with the remainder has visibility:hidden, so assistive technology sees a partial or empty heading and similarly incomplete paragraphs. The complete report text should remain readable while only its visual reveal changes.
- evidence: read
- severity: medium
- fix: site/src/styles/guide-in-order.css
- size: function
- cause: visual masking also hides semantic content
- confidence: sure

## A card can regain a hover after the pointer left during a focus settle
- where: site/src/live/guides/react-stage.tsx:196 (Card)
- scenario: Hover a card, switch focus away so the loop fades its live hover, then move off the card while the page is unfocused. Pointer leave skips the already-fading handle. On focus the loop rises the handles it settled, including that same hover, and the card stays raised with the pointer elsewhere until another interaction reconciles hovers.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts, site/src/live/settle.ts
- size: function
- cause: pointer leave cannot invalidate an automatic rise
- confidence: sure

## Window focus settling is treated as a user stop of the breathing component
- where: site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)
- scenario: Leave focus with breathing on and let the loop draw a settling frame. The focus fade changes the voice to fading, so the frame listener switches the control to Breathe and unmounts its component even though the user left breathing on and the loop intends to rise the same voice on focus. The control should reflect the recorded breathing choice through a temporary focus fade.
- evidence: read
- severity: low
- fix:
- size: design
- cause: focus fades and user stops share the same state test
- confidence: sure

## Three's frame and paused redraw paths author hover changes
- where: site/src/live/guides/three.ts:247 (redraw callback)
- scenario: Leave the mouse still as a part bobs or rotates across its position. The draw callback calls hover(), which cues, fades, or rises voices and records those edits. The same callback runs on a paused panel seek to the end of the tape, so inspecting a recorded pose can itself edit its glow to match the current pointer. The repository requires demo frames to sync, read and draw, with motion authored in blits.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hover voice writes are coupled to painting
- confidence: sure

## Leaving the Three canvas after a rewind can keep a glow active
- where: site/src/live/guides/three.ts:168 (leave)
- scenario: Rewind to a point with a part glowing and a recorded call ahead, then move directly off the canvas so the next event on it is pointerleave. leave clears the pointer and cursor, but hover() suppresses the fade while a future exists. The part remains lit until playback consumes the existing future or another input changes it. Moving over empty space inside the canvas in the same situation goes through hover(true) and fades immediately. Both pointer exits should apply the live input.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointerleave uses the passive replay guard
- confidence: sure

## Files read
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 5 findings, files read: 7 -->
