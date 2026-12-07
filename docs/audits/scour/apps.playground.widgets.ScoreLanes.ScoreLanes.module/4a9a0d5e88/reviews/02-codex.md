## The pass handle intercepts the zero-length fade-out handle
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:235 (ClipLane)
- scenario: A finite, uncut looping clip ends inside the view with fadeOut=0. Its fade-out circle is centered at the end, and the pass rectangle paints afterward over the middle of that circle. Pressing the center of the fade handle and dragging starts a passes edit instead of adding a fade-out.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: overlapping controls painted in the wrong hit-test order
- confidence: sure

## Fade sliders announce maxima below their current values and accepted edits
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)
- scenario: A 2000 ms clip starts at 900 ms in a 1000 ms view and has a 300 ms fade-in. Its slider reports a maximum of 100 ms and a current value of 300 ms. The keyboard edit still increases the fade using the clip's full fade room. The slider should report a range consistent with its edit handler.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: viewport-clipped length used as an edit limit only for accessibility
- confidence: sure

## The pass slider announces an impossible minimum for clips that start partway through a pass
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:243 (ClipLane)
- scenario: Set a 1000 ms one-pass voice to seek 500 ms into its pass. The generated clip has passes=0.5 and the end slider declares its current value as 0.5 while declaring a minimum of 1. The range should reflect the clip's actual snap stops.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed pass bounds ignore custom stops
- confidence: sure

## The header renders a functioning-looking fold button without a fold handler
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:75 (HeaderLane)
- scenario: Render ScoreLanes with headers and omit its optional onFold callback. Every fold control remains focusable and announces an expanded or collapsed button, but clicks, Enter, and Space do nothing. A read-only header should not expose an enabled fold action.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fold control rendered unconditionally
- confidence: sure

## Coincident hit notches and repeated inner-mark labels reuse React keys
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches and InnerMarks)
- scenario: Give a group two hits at the same time, or supply two inner marks with the same label at different times. Both produce duplicate sibling keys. When the mark list changes, React cannot reliably reconcile the marks by identity and can leave duplicate or stale nodes. Distinct entries need distinct keys, or coincident notches can share one rendered shape.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nonunique time and label keys
- confidence: sure

## Clicking inside a skipped clip deselects it
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:214 (.skipped)
- scenario: Click in the middle of the skipped Flash clip in the ScoreLanes story, away from its dashed outline and handles. The polygon has fill:none and SVG's default hit testing only targets its painted stroke. The press goes to the score's deselect handler, so the user has to find a painted dash or another control to select the clip. The outline should retain a hit area across its body.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: removing the polygon fill also removes its interior hit area
- confidence: sure

## Clip hit notches disappear partway through a supported loop count
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Give a clip 100 passes and three hit offsets per pass, all strictly inside each pass, and show its full extent. The first 200 notches render, ending partway through pass 67, even though the pass count is below the 200-pass limit and all 300 hits occur. The notch budget is consumed by hits instead of passes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the pass cap also caps the total number of ticks
- confidence: sure

## A hit exactly on the view boundary disappears from a continuing clip
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:31 (tickTimes)
- scenario: Show the first 1500 ms of a clip with two 1000 ms passes and a hit at 500 ms into each pass. The second notch at 1500 ms disappears even though the clip continues and that time is on the visible ruler. Header ticks and score marks at the same time are shown. The view boundary should be inclusive while the clip's own end remains exclusive.
- evidence: read
- severity: low
- fix:
- size: line
- cause: view boundary and clip end share the same exclusive check
- confidence: sure

## A lane stretches a recorded track to the current view duration
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:30 (TrackLayers)
- scenario: Pass a 2000 ms recorded track to a score showing its first 1000 ms. A track event at 1000 ms draws halfway across the lane, directly over the 500 ms ruler position, and turns bright at a 500 ms playhead. The track should keep the same time scale as its ruler and playhead when the view covers only part of the recording.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: track positions are normalized to the recording length and stretched across the view
- confidence: sure

## Gradient downsampling can discard the recording's final color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Supply a track with 120 samples, all blue except for a red final sample. The stride is two, so the gradient ends at sample 118 and renders entirely blue. The last sample should always contribute a stop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the sampling stride can skip the last index
- confidence: sure

## A large sampled track can take down rendering
- where: apps/playground/src/widgets/ScoreLanes/track.ts:27 (spread)
- scenario: Render a track with 200000 numeric samples, as can occur in a long frame-resolution recording. The extrema calls spread all samples into arguments and can exceed the JavaScript engine's argument limit, throwing before the lane renders. Computing extrema should work over the entire sample array without a function-argument limit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded array spread into Math.min and Math.max
- confidence: likely

## Files read

apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 11 findings, files read: 7 -->
