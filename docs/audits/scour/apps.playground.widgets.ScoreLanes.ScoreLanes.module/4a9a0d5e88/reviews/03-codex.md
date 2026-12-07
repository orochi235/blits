## Clicking the open-loop end button does not end the loop
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:264 (ClipLane)
- scenario: Click the end arrow on the story's open pulse loop without moving the pointer. Pointer down starts an end drag, but pointer up has no preview to apply. Enter on the same button applies an end edit. A click should activate the visible button too.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: pointer activation requires a drag preview
- confidence: sure

## A skipped clip still displays its solo channel trace
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:117 (ClipLane)
- scenario: A fitted span skips a voice that animates a numeric channel. Course sampling still supplies the solo voice's channel values, and the clip draws that trace despite having been skipped. The skipped lane should show the skipped outline without suggesting that the channel played.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: skipped state suppresses fallback but forwards the sampled track
- confidence: sure

## Fade sliders advertise a maximum below their current value when the score ends during a fade
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:211 (ClipLane)
- scenario: An open clip has a 400 ms fade-in and the score is shortened to 200 ms. The slider reports a current value of 400 with a maximum of 200, even though arrow editing uses the clip's own fade room. The slider's reported bounds should include its current value and agree with the available edits.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: visible extent is used as an editing bound
- confidence: sure

## A pass slider exposes bounds unrelated to its actual stops
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:244 (ClipLane)
- scenario: Seek 750 ms into the first pass of a forward clip with a 1000 ms period. The first stop and current value can be 0.25, yet the slider reports a minimum of 1 and a maximum of 200. Its range should reflect the actual editable stops.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: hard-coded pass range ignores custom stops
- confidence: sure

## A header without a fold handler exposes an inert button
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:76 (HeaderLane)
- scenario: Render ScoreLanes with headers and omit the optional onFold callback. The chevron still shows up as a focusable expanded/collapsed button, but clicking it or pressing Enter does nothing. A header that cannot fold should expose no fold control.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: optional fold action is rendered unconditionally
- confidence: sure

## Off-score headers can be selected only with a pointer
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:90 (HeaderLane)
- scenario: Shorten the score so a group's start is beyond the displayed duration. Its label remains visible and clicking it selects the group, but its keyboard-selectable bar disappears and the label is hidden from assistive technology. The visible group selection should remain keyboard accessible.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: keyboard selection is attached only to the conditional bar
- confidence: sure

## A hit exactly at the visible end is omitted from an ongoing clip
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Give an open 1000 ms loop a hit at 500 ms and display a 1500 ms score. The hit at 1500 ms is valid and within the displayed range, but only the 500 ms hit gets a notch. The display boundary should be inclusive, as it is for header notches, while the clip's actual end stays exclusive.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: display boundary shares the exclusive clip-end check
- confidence: sure

## Coincident hits use duplicate React keys
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches)
- scenario: Add two distinct hits at the same time in a voice or group, then edit the timing of one. Blits accepts both hits, but React receives two sibling paths with the same key and cannot reliably reconcile the update. Each rendered notch should have a unique identity or coincident times should render a single notch.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: timestamp used as unique key
- confidence: sure

## Clicking inside a skipped clip deselects the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:215 (.skipped)
- scenario: Click the middle of the skipped flash clip in the grouped story. Its fill is none, so SVG hit testing skips the interior and the score's background handler clears selection. Only the painted dashes receive the clip's pointer handler. The interior should remain clickable for the clip's selection action.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: an unpainted interior is excluded by default SVG hit testing
- confidence: sure

## Played color samples are composited over a second copy of themselves
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: Display a color-only track whose sampled color has alpha 0.5. Behind the playhead, the played gradient is drawn over the still-present 45%-opacity ahead gradient, giving the color an effective alpha of 0.6125 before the other lane layers are considered. The played portion should show the sampled alpha once.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: design
- cause: played and ahead gradients overlap
- confidence: sure

## Color downsampling can drop the final sampled color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Supply 120 regularly spaced samples with blue at the end of the run and red in every earlier sample. The stride of two ends at index 118, so a color-changing track appears red all the way to the end. The gradient should retain its final supplied sample.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: sampling stride does not preserve the endpoint
- confidence: sure

## Clips with several hits per pass lose notches on later visible passes
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Show a 100-pass clip with three hits per pass and room for all its passes in the score. The pass dividers continue through the clip, but the notches stop after the 200th hit, partway through pass 67. The score should draw the hits for every displayed pass through the supported pass limit.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: pass limit also applied to the total hit count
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
