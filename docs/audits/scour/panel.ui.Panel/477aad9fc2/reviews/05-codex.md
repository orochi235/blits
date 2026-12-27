## A scaled containing block puts the panel in the wrong place
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Host the floating panel inside an element with transform: scale(1.5) and transform-origin: top left. A CSS left of 16 moves the panel 24 client pixels, so the code mistakes the extra 8 pixels for a containing-block offset. Mounting and dragging then put the panel at different client coordinates from its clamped position or pointer target.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: CSS offsets and client coordinates treated as having the same scale
- confidence: sure

## The panel drifts when its containing block moves without resizing
- where: packages/panel/src/ui/place.ts:121 (usePlace)
- scenario: Open a floating panel in a fixed-width transformed host below a banner, then expand the banner so the host moves down without resizing the panel or scrolling. Its old client-to-CSS offset stays in use, so the panel moves with the host and can leave the viewport until a resize or scroll triggers a measurement.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no measurement on position-only changes of the containing block
- confidence: sure

## Switching an armed docked panel to its pill leaves page picking active
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: With the saved floating position collapsed, mount Panel docked, turn on subject picking, then change docked to false on the same component and source. The pill replaces the pick button, but neither toggleOpen nor subscription cleanup runs. The next page click can still be intercepted even though the panel has collapsed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: disarm tied to the collapse button instead of panel visibility
- confidence: sure

## An unrelated pointer leaving a row can clear the current outline
- where: packages/panel/src/ui/Side.tsx:95 (Side)
- scenario: Leave a mouse on subject A, then hover a pen over subject B on a pen-enabled laptop. Move the mouse off A while the pen remains over B. The leave handler clears the viewer's hover regardless of the row or pointer that owns it, so B's outline vanishes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer leave clears hover without checking ownership
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts
<!-- done: 4 findings, files read: 6 -->
