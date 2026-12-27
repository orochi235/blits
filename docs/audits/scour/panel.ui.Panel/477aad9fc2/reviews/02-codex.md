## Scrub can stay at an unacknowledged target after the page reconnects
- where: packages/panel/src/ui/Clock.tsx:33 (useScrub)
- scenario: Keep a public Panel mounted on a wireSource over a reconnecting Wire, and replace the peer while a scrub seek is in flight. The replacement can begin with the same mix ID held and no acknowledgment for that seek. Calling wireSource.refresh() sends the new state through the same Source, so the scrubber keeps displaying the lost command's target instead of the replacement clock's time.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/wire.ts
- size: design
- cause: pending seek has no connection lifetime
- confidence: sure

## The grid menu removes exact presets when the current grid rounds to the same label
- where: packages/panel/src/ui/Clock.tsx:159 (gridsWith)
- scenario: Set an app mix grid to 83.34 ms. Its option reads 12/s, so the menu drops the exact 1000/12 ms option. Picking 12/s cannot set an exact 12 Hz grid directly, even though the two intervals yield different sample times. Both values should be selectable and distinguishable.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/time.ts
- size: function
- cause: display rounding used as option identity
- confidence: sure

## A translated containing block can move a settled panel offscreen without triggering measurement
- where: packages/panel/src/ui/place.ts:113 (usePlace)
- scenario: Render the public floating Panel inside a container with a transform and slide the container sideways by updating its transform. The panel dimensions, scroll position, and viewport can all stay unchanged. Its bounding box moves with the container, but the hook keeps the old origin and can leave the drag surface offscreen even after the slide ends.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: origin invalidation ignores position-only changes
- confidence: sure

## Dragging under a scaled containing block moves the panel by the wrong distance
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Render the floating Panel inside an app container with transform: scale(0.8), then drag its bar 100 viewport pixels. The hook computes a viewport-space target, subtracts a translation-only origin, and writes local CSS coordinates that the ancestor scales again. The panel travels about 80 pixels on the initial move and can drift from its clamp on later moves.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: local and viewport coordinates treated as differing only by translation
- confidence: sure

## Leaving one subject row with a pen clears the mouse's outline on another row
- where: packages/panel/src/ui/Side.tsx:95 (Side)
- scenario: On a device with a mouse and hovering pen, enter subject A with the pen, then enter subject B with the mouse while the pen is still in range. Move the pen out of A. The leave handler clears the panel's sole hover slot and removes B's outline even though the mouse stays over B.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover keyed only by viewer, with unconditional pointer leave
- confidence: sure

## Screen readers cannot determine whether picking or circles are active
- where: packages/panel/src/ui/Side.tsx:72 (Side), packages/panel/src/ui/Side.tsx:106 (Side)
- scenario: Activate Pick or Circles with a keyboard and screen reader. Each toggle keeps its accessible name and has no exposed pressed state. Sighted users get the bp-on styling, but the screen reader has no equivalent state to announce.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: toggle state exposed only as a CSS class
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts

<!-- done: 6 findings, files read: 6 -->
