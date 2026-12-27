## Dragging and clamping use the wrong coordinate conversion under a scaled ancestor
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Mount the floating panel inside a host with `transform: scale(0.5)` and a top-left transform origin. A 100px change to inline left moves the bounding rectangle by 50 viewport pixels. The code measures the difference as a change in containing-block origin and then applies a viewport-pixel correction as CSS pixels, so the panel lags the pointer and a computed on-screen position can still be clipped.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: origin subtraction assumes a one-to-one mapping between containing-block and viewport axes
- confidence: sure

## Layout shifts can move a floating panel without triggering a new measurement
- where: packages/panel/src/ui/place.ts:113 (usePlace)
- scenario: Mount the panel inside a positioned host with `transform: translateZ(0)`, then insert a banner above the host in normal flow. The host and panel move down without changing the panel's size or firing scroll or resize. The panel keeps the old origin and can move below the viewport even though its saved viewport position has not changed.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: resize observation tracks size changes but misses containing-block movement
- confidence: sure

## Changing from docked to collapsed can leave the invisible page picker armed
- where: packages/panel/src/ui/Panel.tsx:156 (Panel)
- scenario: Render a docked Panel with the default closed floating placement, arm the page picker, and rerender that same Panel with docked=false. The picker button disappears into the collapsed pill, but the agent stays armed and intercepts the next page click. Closing the open floating window via its collapse button disarms it. Becoming collapsed through the prop should also disarm it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: disarm is tied to the collapse button and source cleanup instead of the window becoming hidden
- confidence: sure

## A second pick-button press cannot cancel an arm still in transit
- where: packages/panel/src/ui/Side.tsx:75 (Side)
- scenario: In the DevTools panel, click pick and immediately click it again before a round trip through the extension ports. Both presses read arming=false and send arm-on, leaving the page intercepting clicks after the user toggled twice. The panel should allow the queued arm to be canceled.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/ui/state.ts
- size: design
- cause: toggle decisions use only acknowledged state
- confidence: sure

## The wrong pointer can clear a subject outline
- where: packages/panel/src/ui/Side.tsx:94 (Side)
- scenario: Leave a mouse cursor over subject A, hover a pen over subject B, then move the mouse outside the list while the pen remains over B. The mouse leave sends clear and removes B's page outline. The outline should stay on B while the newer hover is active.
- evidence: read
- severity: low
- fix:
- size: design
- cause: hover ownership is tracked by viewer without pointer identity
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts

<!-- done: 5 findings, files read: 6 -->
