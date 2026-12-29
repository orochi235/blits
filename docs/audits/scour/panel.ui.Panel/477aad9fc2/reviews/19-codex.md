## Fullscreen content covers the floating debugger
- where: packages/panel/src/ui/place.ts:147 (usePlace)
- scenario: Open the floating debugger and then make the page's video or canvas container fullscreen. The fullscreen element enters the top layer above the already open panel. Even if entering fullscreen triggers a resize, enterTopLayer returns false for an open popover and leaves its stacking order alone. The debugger is covered while the user is inspecting fullscreen playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an open panel is never raised on fullscreen entry
- confidence: sure

## Removing the panel host during a drag can disable later drags
- where: packages/panel/src/ui/place.ts:239 (usePlace)
- scenario: Start dragging the pill, have the page temporarily detach its debugger host, release the pointer while the host is detached, then reinsert it. The captured element is disconnected, so capture loss is delivered to the document and the pointer release does not hit the detached pill. The React tree is still mounted and reuses the same pill. The stale dragging ref rejects the next pointer-down even after placement reopens the popover.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag cleanup depends on events at the capture target
- confidence: sure

## A web component button in the host bar can start a panel drag
- where: packages/panel/src/ui/place.ts:221 (usePlace)
- scenario: Supply a custom element through Panel's bar prop with an ordinary button in its open shadow root. A pointer-down on that button reaches the bar with the custom element as its retargeted target. The closest check misses the button and captures the pointer on the bar. Moving the mouse drags the panel, and release is delivered to the bar instead of completing the button's click.
- evidence: read
- severity: low
- fix:
- size: function
- cause: control detection uses the retargeted element instead of the composed path
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 3 findings, files read: 4 -->
