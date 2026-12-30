## A host layout move can carry the floating panel offscreen in the fallback browser
- where: packages/panel/src/ui/place.ts:147 (usePlace)
- scenario: In a browser without popovers, mount the panel under a translated app root. Open an app drawer that changes the root's transform from `translateX(0)` to `translateX(-300px)` without resizing either element or scrolling. The pill at x=16 moves to x=-284, despite the panel's viewport clamp. The panel should remain at x=16 when its fixed containing block moves.
- evidence: read
- severity: low
- size: function
- cause: the fallback remeasures on box size and viewport events, which do not observe changes to the containing block's position
- confidence: sure

## Panel dragging takes pointer capture from native media controls in the host bar
- where: packages/panel/src/ui/place.ts:221 (usePlace)
- scenario: A host passes `<audio controls src="/preview.wav" />` as the floating panel's documented React bar content. Press and drag the audio timeline. The browser retargets the press from its internal media control to the audio element, which matches none of the drag exclusions, so the bar captures the pointer and moves the whole panel. The native timeline should receive the gesture.
- evidence: read
- severity: low
- size: line
- cause: the drag exclusion omits media elements with native controls
- confidence: likely

## Files read

packages/panel/src/ui/Clock.tsx  
packages/panel/src/ui/Panel.tsx  
packages/panel/src/ui/place.ts  
packages/panel/src/ui/time.ts

<!-- done: 2 findings, files read: 4 -->
