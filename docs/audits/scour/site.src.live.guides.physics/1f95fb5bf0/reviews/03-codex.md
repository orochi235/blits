## A paused debug-panel seek leaves the physics canvas at its old frame
- where: site/src/live/guides/physics.ts:110 (demo frame registration)
- scenario: Click the stage's Pause button and then seek to an earlier frame with the debug panel after the boxes have fallen. The stage stops calling the sole canvas renderer, so both the boxes and the Tidy/Let go label stay at the old frame until playback resumes. They should show the sought state while paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: canvas and button only redraw during playback
- confidence: sure

## Losing focus fades the Tidy command marker and temporarily reverses the button label
- where: site/src/live/guides/physics.ts:97 (tidy)
- scenario: Click Tidy, then focus a second window while the demo stays visible. The default settle fades the marker along with the animated voices, and `tidy()` then reports off even though `tidied` still holds 1. The button changes to Tidy during the settle and back to Let go on return even though no toggle occurred.
- evidence: read
- severity: low
- fix:
- size: function
- cause: command state is inferred from a voice affected by focus fades
- confidence: sure

## An exact-fit row loses a column at ordinary canvas widths
- where: site/src/live/guides/physics-spots.ts:17 (spotsFor)
- scenario: A canvas measured at 164 CSS pixels initializes a 4.1 m world. Six 0.6 m boxes and five 0.1 m gaps fit that width, but in JavaScript `(4.1 + 0.1) / (0.6 + 0.1)` rounds just below 6. The twelve tidy boxes go into rows of 5, 5, and 2 instead of two rows of 6.
- evidence: read
- severity: low
- fix:
- size: line
- cause: floor applied to a rounded exact-fit quotient
- confidence: sure

## A paused debug-panel seek leaves the scrubbing guide's dots and controls stale
- where: site/src/live/guides/scrubbing.ts:116 (demo frame registration)
- scenario: Click the stage's Pause button and seek with the debug panel after making a dot hop. The frame loop is stopped and the only immediate redraw path handles the guide's own slider input, leaving the dots, ghosts, slider and time label at the previous frame. They should show the new mix time and pose as soon as the panel seeks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external seeks have no redraw listener
- confidence: sure

## Replaying a Tidy click restores its button marker but leaves the blend target wrong
- where: site/src/live/guides/physics.ts:99 (Tidy click handler)
- scenario: Click Tidy, let the boxes settle, click Let go, then seek to just before the original Tidy click and play forward. Replay cues the Tidy marker and the button reads Let go, but replay never executes `tidied.set(1)`. The live level remains at the last host-written value, 0, so the boxes can stay under physics instead of tidying. Similarly, branching before Tidy after a run that ended tidied can leave the boxes tidying with the marker absent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the tape records the marker while live blend reads use a separate mutable level
- confidence: sure

## Rapid gusts can lift boxes over the walls and out of the demo
- where: site/src/live/guides/physics.ts:105 (canvas click handler)
- scenario: Rapidly click the canvas while the boxes are near the right wall. Each click adds a full second of upward force on every box, with overlapping voices summing, so several gusts can lift boxes past the 6 m wall while also pushing them right. Boxes can leave the visible world and fall past the finite floor instead of staying in the play area.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded overlapping gusts in a world with an open top
- confidence: likely

## A gust accepted before the first frame can expire without pushing anything
- where: site/src/live/guides/physics.ts:105 (canvas click handler)
- scenario: On a page open for more than a second, click as soon as Rapier finishes setting up, before the first animation frame. The handler cues a 1,000 ms patch on an unsynced mix at mix time 0. The first sync uses the page's animation timestamp, already past the end of the gust, so the accepted click produces no push.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timed input enabled before the mix is first synced
- confidence: sure

## Holding the scrubber thumb leaves playback running until the first value change
- where: site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)
- scenario: Press the thumb at the live edge and hold it still, then drag. A press that does not change the native range value emits no input event, so the mix continues to advance and the demo rewrites the slider bounds under the held thumb. The guide says to stop syncing while the thumb is held, so the range should stay fixed from the start of the drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointerdown tracks the pointer without entering the scrub hold
- confidence: sure

## Files read

site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts

<!-- done: 8 findings, files read: 3 -->
