## Fade sliders announce a maximum below their current value
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)
- scenario: A 1000 ms clip starts 100 ms before the end of the view with a 300 ms fade-in. The slider reports a maximum of 100 ms and a current value of 300 ms, while its keyboard edit handler still permits fades based on the full clip. The slider should describe the range it actually edits.
- evidence: read
- severity: low
- size: function
- cause: the slider range uses viewport-clipped length
- confidence: sure

## The passes slider can report a value below its minimum or no numeric value
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:244 (ClipLane)
- scenario: Seek 750 ms into a one-pass 1000 ms voice, or place an infinite loop under a finite group cut. The first slider exposes 0.25 against a minimum of 1, and the second omits its numeric value because the actual pass count is infinite. The slider should expose a valid range and current position for the available end stops.
- evidence: read
- severity: low
- size: function
- cause: fixed whole-pass range paired with raw pass count
- confidence: sure

## A header offers a fold button even when folding is unavailable
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:75 (HeaderLane)
- scenario: Render ScoreLanes with a header and omit the optional onFold prop. The chevron still takes keyboard focus and announces itself as a fold button, but click, Enter, and Space cannot change the header. The control should only offer folding when the caller supports it.
- evidence: read
- severity: low
- size: function
- cause: unconditional control with an optional action
- confidence: sure

## A clip starting after the visible range still puts an end handle on the viewport edge
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)
- scenario: Set the Arrangement story's duration to 1000 ms. The finite Settle clip starts at 3000 ms, yet its end slider is rendered at x=997 through x=1003 and remains focusable and draggable. The clip has no visible extent to edit at the right edge.
- evidence: read
- severity: medium
- size: function
- cause: the clamped end is rendered without checking whether the clip intersects the view
- confidence: sure

## The fade-out handle covers the fade-in handle when the fades meet
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:217 (ClipLane)
- scenario: A 1000 ms clip has a 400 ms fade-in and a 600 ms fade-out. Both four-unit circles are drawn at the same point, and the later fade-out circle receives every pointer press there. The user can no longer grab the fade-in handle to shorten it.
- evidence: read
- severity: medium
- size: function
- cause: coincident controls share the same hit region
- confidence: sure

## Clicking the end-loop button does not end the loop
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:264 (ClipLane)
- scenario: Click and release the right arrow on an indefinite clip without moving the pointer. The score selects the clip and clears the drag without a passes edit. Enter on the same button applies the first finite stop. Pointer activation should perform the same end-loop action, while a drag can remain a separate gesture.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: pointer activation starts a drag but only keyboard activation commits without movement
- confidence: sure

## A hit exactly at the viewport end disappears from clip lanes
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: A clip starts at 0, ends at 1000 ms, and has a hit at 500 ms. With a 500 ms viewport the hit is still inside the clip, but no notch is drawn. Header notches and score marks accept times at the viewport boundary.
- evidence: read
- severity: low
- size: line
- cause: the exclusive clip end and inclusive view end share one bound
- confidence: sure

## Multi-hit loops lose visible notches before the pass limit
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: An open 200 ms loop has three hits per pass and the view shows 100 passes. The notch list stops at 200 entries, dropping the third hit in pass 67 and every hit after it despite all 100 passes fitting the pass limit.
- evidence: read
- severity: low
- size: line
- cause: the pass limit is applied again to the aggregate output count
- confidence: sure

## Coincident hits produce duplicate React keys
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches)
- scenario: Add two distinct events at the same time in a voice or group. Both valid hits produce the same React key, which warns and can leave stale notches when one hit is moved or deleted. Coincident hits need one rendered notch or distinct keys.
- evidence: read
- severity: low
- size: function
- cause: a timestamp is used as a unique hit identity
- confidence: sure

## Gradient thinning can discard the final color sample
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Draw a 120-sample track with blue at sample 118 and red at sample 119. The loop samples every second entry and ends at 118, so the gradient extends blue through the end while the final sample is red.
- evidence: read
- severity: low
- size: line
- cause: fixed stride without preserving the last sample
- confidence: sure

## The center of a skipped clip does not respond to selection
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:214 (.skipped)
- scenario: In the Groups story, click inside the dashed outline of the skipped Flash clip. A painted dash can select it, but its center is outside the polygon's pointer hit region, so the score deselects instead. The outlined body should keep the same selection target as the other clip bodies.
- evidence: read
- severity: low
- size: line
- cause: removing the fill also removes the interior SVG hit region
- confidence: sure

## Played translucent track colors are composited twice
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: A color-only voice has a red sample with 50% coverage in the played part of the track. The faint copy contributes 22.5% red beneath the full copy, so the track renders about 61% red coverage instead of the sampled 50%. The played gradient should render the sampled coverage once.
- evidence: read
- severity: low
- size: function
- cause: the ahead gradient also paints underneath the played gradient
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 12 findings, files read: 7 -->
