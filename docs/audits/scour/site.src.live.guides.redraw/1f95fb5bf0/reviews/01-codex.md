## Catch up advances the demo from a host-maintained clock
- where: site/src/live/guides/frame-loop.ts:140 (endHiddenPlay and catchHidden)
- scenario: Cue a trip, select Catch up, and click Hide. Instead of resuming the mix against the frame timestamp, the demo accumulates hidden playback milliseconds in local state, syncs at a fabricated timestamp, paints from the timer handler, and rebases before the real frame. CLAUDE.md requires the mix to own playback time and frames to use sync with their actual timestamps.
- evidence: read
- severity: medium
- size: design
- cause: simulated playback clock outside the mix
- confidence: sure

## Selecting Catch up after returning can apply an already discarded gap
- where: site/src/live/guides/frame-loop.ts:146 (catchHidden)
- scenario: Hide midway through a trip with Pick up selected. Wait for it to return and draw a frame, then select Catch up. The previous hidden interval is still in hiddenPlayed, so the moving bar jumps by about 1.5 seconds immediately. The selected policy is for returning from Hide, and Pick up already rebased that return.
- evidence: read
- severity: medium
- size: function
- cause: retained elapsed time after the hidden interval ends
- confidence: sure

## The typing effect exposes partial words to assistive technology
- where: site/src/live/guides/in-order.ts:43 (typed)
- scenario: Read the report with a screen reader while the title or a line is typing. The accessible text is the currently drawn prefix because the rest has visibility: hidden. A heading can be read as “Quar”, and completing the heading does not announce the missing text. The visual reveal should leave a complete accessible heading and paragraph.
- evidence: read
- severity: low
- size: function
- cause: the animated text doubles as the accessible text
- confidence: sure

## A card's hover target moves beyond the stationary button
- where: site/src/live/guides/react-stage.tsx:174 (Card)
- scenario: Leave the mouse just above a card's stationary button while breathing is on. The translated and scaled span can move under the mouse and count as a pointer entry on the button, even when the pointer never entered the button's box. That cues an additional lift from the hover and changes the hit area again. The button designated as the hit target should keep a stationary hover and click area.
- evidence: read
- severity: low
- fix: site/src/styles/guide-react.css
- size: line
- cause: the transformed descendant participates in pointer hit testing
- confidence: sure

## A later change can be discarded by a draw earlier in the same browser frame
- where: site/src/live/guides/redraw.ts:14 (request)
- scenario: Queue a normal draw, then a frame callback that seeks, then a redraw request, in that callback order. The normal draw paints the old pose. The seek's notification sees that the redraw callback is already queued and returns. That callback's timeout then submits the same animation-frame timestamp as the old draw and is skipped. If playback is held after the seek, the old pose can remain on screen until another change.
- evidence: read
- severity: medium
- size: function
- cause: redraw deduplication tracks frame timestamps without tracking changes after a paint
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
<!-- done: 5 findings, files read: 5 -->
