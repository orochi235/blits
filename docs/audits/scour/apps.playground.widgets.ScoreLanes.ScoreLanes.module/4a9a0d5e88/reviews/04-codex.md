## The pass handle intercepts pointer drags on a zero-length fade-out handle
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:235 (ClipLane)
- scenario: Select a finite one-pass clip with no fade out and drag the center of the visible fade-out dot → its center is also inside the transparent pass rectangle painted after it, so the drag edits passes instead of introducing a fade.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: overlapping handles painted in hit-test order
- confidence: sure

## Fade sliders report bounds that their edit handlers do not enforce
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)
- scenario: Show the first 1000 ms of a 2000 ms clip and increase an 800 ms fade-in past 1000 ms using the keyboard → dragEdit accepts the larger value because there is room on the clip, while the slider still reports a maximum of 1000 ms and a current value above it. A group cut can produce the same mismatch within the viewport.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slider bounds use the visible extent instead of the editable extent
- confidence: sure

## Pass sliders announce incorrect bounds for partially played clips
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:244 (ClipLane)
- scenario: Cue a one-pass voice halfway into its pass → playOf gives it 0.5 passes and the slider announces a current value of 0.5 with a minimum of 1. Its actual stops can start at 0.5 and top out below 200.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bounds ignore clip-specific snap stops
- confidence: sure

## A group-cut loop renders a slider with no current value
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:246 (ClipLane)
- scenario: Put an infinite forward loop inside a group that cuts it before the score ends → shownEnd is finite so the pass slider renders, but the underlying passes value is Infinity so the required aria-valuenow is absent.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the slider uses the uncut pass count for its current value
- confidence: sure

## Skipped clips only respond to pointer presses on their outline
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:214 (.skipped)
- scenario: Press the middle of a skipped clip's visible outline → fill:none leaves the polygon interior outside the default SVG hit region and the pointer reaches the score's deselect handler. Pressing the border or using the keyboard selects the clip.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: removing the fill also removes the interior hit target
- confidence: sure

## Headers advertise a fold button when folding is unavailable
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:76 (HeaderLane)
- scenario: Render a score with headers and omit the optional onFold callback → each header still exposes a pointer and keyboard button announcing that it folds or unfolds, but activation has no effect.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fold control rendered unconditionally
- confidence: sure

## Headers beyond the score lose their keyboard selection target
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:89 (HeaderLane)
- scenario: Supply a header whose start lies beyond the displayed duration → the label still selects it on pointer press, but the conditional bar disappears and the aria-hidden label has no keyboard equivalent.
- evidence: read
- severity: low
- fix:
- size: function
- cause: accessible selection tied to the visibility of the bar
- confidence: sure

## A clip hides a hit exactly at the visible score boundary while it is still playing
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Show a 2000 ms clip with a hit at 1000 ms in a score ending at 1000 ms → the clip excludes that hit, even though a header notch or ruler mark at the same score time is included. Increasing the score duration makes the missing notch appear.
- evidence: read
- severity: low
- fix:
- size: line
- cause: one exclusive comparison handles both clip termination and viewport clipping
- confidence: sure

## The tick limit counts notches instead of passes
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Draw a repeating clip with four in-pass hits over 60 visible passes → only the first 200 hits are drawn, leaving the final 10 passes without any notches although all are within the 200-pass drawing limit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the pass cap is also applied to the total notch count
- confidence: sure

## Simultaneous hits produce duplicate React keys for notches
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches)
- scenario: Give a clip hits for two different events at 100 ms, then edit both to 200 ms → the two old paths share a key, so during React's keyed reconciliation one old path can be left behind when the 100 ms key is replaced.
- evidence: read
- severity: low
- fix:
- size: line
- cause: time used as a unique key even when two hits coincide
- confidence: likely

## The played weight is composited over the unplayed weight
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: Scrub past a region of a track with positive weight → the 40%-opaque played area is painted over the existing 18%-opaque area in the same region, producing roughly 51% effective opacity for an opaque fill. The same layering affects fallback polygons and gradients with translucent colors.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: function
- cause: the ahead layer is painted across the full run
- confidence: sure

## Gradient decimation can drop the final sampled color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Draw a 120-sample color track whose final sample changes from blue to red → the stride of two stops at index 118 and SVG extends blue through the end, although index 119 records red.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stride sampling does not preserve the last endpoint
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
