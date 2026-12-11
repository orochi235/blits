## A touch drag starting on a track loses scrubbing after the first seek
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Start a horizontal touch drag on a track's SVG or its background. The browser implicitly captures the pointer on the touched descendant. Once the drag passes the slop, Timeline seeks and transfers capture to the slider. The descendant's lostpointercapture bubbles through the slider and clears the active press, so subsequent moves and release no longer seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: bubbled descendant capture loss treated as slider capture loss
- confidence: sure

## Screen readers cannot read the Score timeline's track names
- where: site/src/explainers/kit/Timeline.tsx:69 (Timeline)
- scenario: Open the Score explainer with a screen reader and expand its tracks. The lead, chorus, and chords labels sit inside a role=slider subtree whose descendants are presentational. The explicit accessible name is just Time, and Score has no ledger that exposes those track names separately. The time control and the expanded track labels should both be available.
- evidence: read
- severity: low
- fix:
- size: function
- cause: track labels nested inside a slider role
- confidence: sure

## Small diagonal finger drift cancels a tap without starting a scrub
- where: site/src/explainers/kit/Timeline.tsx:124 (Timeline)
- scenario: Touch a track, move 6 px right and 6 px down, and lift. Pointer moves stay under the 8 px slop on both axes, so they do not start or reject a drag. Release measures the same move as 8.49 px and discards the tap. A movement that stays inside the tap slop throughout should still seek on release.
- evidence: read
- severity: low
- fix:
- size: line
- cause: move and release use different distance metrics
- confidence: sure

## A late-starting voice can plot its constant color instead of its changing color
- where: site/src/explainers/kit/courses.ts:86 (coursesOver)
- scenario: Use the delayed last-channel pattern from the player tests for a voice with two color(last()) ledger channels. The first paints constant red while active and the second changes hue. The first channel's samples include undefined before the voice starts and red afterward, so it passes the variation test and wins by channel order. The band should select the second channel, whose color changes while the voice paints.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing color samples count as a distinct paint color
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts

<!-- done: 4 findings, files read: 5 -->
