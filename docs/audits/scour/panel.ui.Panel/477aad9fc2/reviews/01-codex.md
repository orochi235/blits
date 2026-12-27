## A custom grid can remove the preset needed to replace it
- where: packages/panel/src/ui/Clock.tsx:157 (gridsWith)
- scenario: An app sets its mix grid to 33.334 ms. The menu labels that value and the 1000/30 ms preset “30/s” and removes the preset. Choosing “30/s” therefore cannot set an exact 30 Hz grid directly. The user must first switch away, which changes the mix grid before switching back.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/time.ts
- size: function
- cause: rounded labels used to identify distinct grid values
- confidence: sure

## A scaled host makes the floating panel miss its position and drag distance
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Mount the floating panel inside a host with transform: scale(2), then drag its bar by 30 viewport pixels. The hook treats the scaled containing block as a pure offset and freely mixes viewport pixels with CSS left and top, so with the origin held fixed the panel moves 60 viewport pixels. Remeasuring also changes the inferred origin as left and top change, so screen clamping and pointer tracking can disagree.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: viewport to containing-block conversion assumes translation only
- confidence: sure

## A moving containing block can carry the floating panel offscreen
- where: packages/panel/src/ui/place.ts:113 (usePlace)
- scenario: A host renders the floating panel inside a translated drawer and then slides the drawer out with a CSS transform transition. The panel's bounding position moves while its dimensions, the viewport and scroll offsets stay fixed. The observer and listeners never refresh the origin, so the panel can disappear with the drawer despite its viewport position being clamped.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: containing-block position changes are observed only through size and viewport events
- confidence: sure

## A pen leaving one subject row clears a mouse hover on another
- where: packages/panel/src/ui/Side.tsx:8 (hoverOn)
- scenario: Leave a mouse over one row on a pen-capable desktop, hover a second row with a pen, and lift the pen out of hover range. The pen's entry overwrites the viewer's mouse hover and its departure clears the outline. The mouse is still over the first row, but its outline will not return until it leaves and enters again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: simultaneous pointers share one hover entry per viewer
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts

<!-- done: 4 findings, files read: 6 -->
