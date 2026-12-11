## A touch drag stops scrubbing when capture moves from a track child to the slider
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Start a horizontal finger drag on a track's SVG path or background. The browser implicitly captures the pointer on that child. At the drag threshold the slider takes capture and seeks once. The child's bubbling lostpointercapture then clears the slider's active pointer, so the rest of the drag and release no longer seek. Scrubbing should follow the finger through release.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bubbling capture loss mistaken for loss of slider capture
- confidence: sure

## A diagonal finger movement can be too small to drag and too large to tap
- where: site/src/explainers/kit/Timeline.tsx:124 (Timeline)
- scenario: Tap the track with ordinary finger drift of 6 CSS pixels right and 6 down. The move is below the 8-pixel per-axis slop so it never starts or rejects a drag, but the release uses Euclidean distance, about 8.5 pixels, and discards the tap. A gesture that stays inside the drag threshold should still tap.
- evidence: read
- severity: low
- fix:
- size: line
- cause: different distance metrics for the same touch threshold
- confidence: sure

## Turning off a Home voice leaves its timeline showing it as played
- where: site/src/explainers/kit/courses.ts:111 (tracksOf)
- scenario: Untick Tint in the Home ledger and scrub forward. The live player sets the voice's weight to zero and the swatches stop receiving its color, but tracksOf only samples a separate player made from the original scene and config. The timeline continues to reveal the full played color band for Tint as the playhead advances. The track should reflect that Tint is switched off.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/Timeline.tsx
- size: design
- cause: the track data has no input for live voice switches
- confidence: sure

## The Channel number line loses its scale at a 320-pixel viewport
- where: site/src/explainers/kit/draw.ts:83 (numberLine)
- scenario: Open Channel on a 320 CSS pixel viewport. With the page's 16-pixel side padding the canvas has at most 288 pixels. The tick budget is at most three across the 152-pixel axis. For Channel's -2 to 4 scale, ticksFor rounds the step up to 5 and aligns it to multiples of 5, leaving only a tick at 0. The axis needs a second labeled position so the reader can tell what distance on the bar means.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the rounded tick interval can leave only one aligned tick on an ordinary scale
- confidence: sure

## The timeline intercepts the document's Ctrl+Home and Ctrl+End shortcuts
- where: site/src/explainers/kit/Timeline.tsx:79 (Timeline)
- scenario: With the timeline focused on a long documentation page, press Ctrl+Home or Ctrl+End to navigate to the start or end of the page. The slider cancels the browser default and asks the explainer to pause and seek instead. The unmodified Home and End keys already provide slider navigation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the key handler ignores navigation modifiers
- confidence: sure

## Screen readers cannot discover the open timeline's track names
- where: site/src/explainers/kit/Timeline.tsx:71 (Timeline)
- scenario: Open the Home explainer's tracks and read through the timeline using a screen reader. Pulse, Wave, Tint and their channel labels are visible, but they are descendants of a slider, whose descendants are presentational. The slider exposes only its Time label and current seconds. Track and channel names should be available to assistive technology when the tracks are open.
- evidence: read
- severity: low
- fix:
- size: design
- cause: track labels nested inside a presentational slider subtree
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 6 findings, files read: 5 -->
