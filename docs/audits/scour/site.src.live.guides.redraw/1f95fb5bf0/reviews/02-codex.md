## The frame-loop demo keeps a separate playback clock while hidden
- where: site/src/live/guides/frame-loop.ts:140 (endHiddenPlay)
- scenario: Select Catch up, hide an active trip, and pause and resume during the hidden interval. The demo measures each playing segment with frameTime(), accumulates it in hiddenPlayed, and fabricates a sync timestamp from that accumulator. This violates CLAUDE.md's requirement that the mix own demo time and that playback control use blits.
- evidence: read
- severity: medium
- size: design
- cause: host-owned hidden playback elapsed time
- confidence: sure

## Changing the return mode after Hide can advance the trip retroactively
- where: site/src/live/guides/frame-loop.ts:160 (Hide timeout)
- scenario: Leave Pick up selected, hide partway through a trip, and wait for the trip to resume. Click Catch up after a few normal frames. The completed hidden interval still sits in hiddenPlayed, so the button immediately syncs and paints the trip about 1.5 seconds ahead. The choice is labeled On return and should apply to the next return once the previous one has completed.
- evidence: read
- severity: medium
- size: line
- cause: accumulated hidden time survives pickup
- confidence: sure

## A hover can come back after the pointer leaves during the focus fade
- where: site/src/live/guides/react-stage.tsx:197 (Card onPointerLeave)
- scenario: Hover a card, switch focus to another window without moving the pointer, then move the pointer off the card while the guide is still visible in the unfocused window. The guide's blur settle already put the hover voice in fading, so pointer leave leaves no record that the pointer left. Refocusing via the keyboard lets loop's settle rise the same voice and raise the card indefinitely, although the pointer is elsewhere.
- evidence: read
- severity: medium
- size: function
- cause: focus fade and pointer departure share the same voice state
- confidence: likely

## A queued redraw can discard an update made after the regular paint
- where: site/src/live/guides/redraw.ts:10 (draw)
- scenario: Queue a regular frame callback that draws, a second callback that seeks the mix, and the helper's already-requested redraw in that order. The seek's request sees the pending redraw and coalesces into it. All three callbacks share one animation-frame timestamp. The fallback then skips the paint because the regular draw used that timestamp, leaving the pre-seek pose visible if the loop has stopped.
- evidence: read
- severity: low
- size: function
- cause: redraw deduplication compares timestamps without tracking invalidations
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 4 findings, files read: 5 -->
