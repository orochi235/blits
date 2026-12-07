## Fade sliders can announce a current value above their maximum
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:94 (ClipLane)
- scenario: A clip starts at 900 ms in a 1000 ms view and has a 200 ms fade-in on a 500 ms pass. Its slider reports 200 ms against a maximum of 100 ms. Keyboard editing uses the underlying clip's fade room and can increase the value even farther past the announced maximum.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Slider range uses the visible extent while edit limits use the authored extent
- confidence: sure

## The pass slider announces an invalid range for partway clips
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:243 (ClipLane)
- scenario: Start a one-pass voice halfway through. Its remaining pass count and first valid stop are 0.5, but the slider reports a value of 0.5 with a minimum of 1. A group-cut infinite loop also takes this finite-edge branch and omits the current value entirely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Fixed whole-pass range and finiteness based on the rendered end
- confidence: sure

## An uneditable loop end still appears as an active slider
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:234 (ClipLane)
- scenario: Give a voice a backward start at zero, which produces an empty list of valid pass stops. The end still receives pointer and keyboard input as a slider, but dragEdit rejects every end edit. A non-operable end should have no editing affordance.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Handle visibility ignores whether the clip has valid stops
- confidence: sure

## Headers advertise folding even when the caller provides no fold action
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:75 (HeaderLane)
- scenario: Render ScoreLanes with a header and omit the optional onFold callback. The chevron is focusable and announced as a fold button, but clicking it or pressing Enter leaves the block expanded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Unconditional fold button around an optional callback
- confidence: sure

## Full-length fades make the fade-in handle unreachable by pointer
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:202 (ClipLane)
- scenario: Set a 1000 ms clip to a 400 ms fade-in and a 600 ms fade-out. Both handle circles have the same center and radius. The later fade-out circle captures every press there, so a pointer user cannot shorten the fade-in directly.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Coincident fade controls with identical hit areas
- confidence: sure

## Skipped clip interiors deselect the score when clicked
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:214 (.skipped)
- scenario: Click the middle of the dashed skipped clip shown in the fitted-block story. The unfilled SVG polygon only receives pointer events on its dashed stroke, so the press reaches the score's deselect handler. The visible clip body should select the clip across its interior as other bodies do.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Skipped body has no painted fill or explicit interior hit area
- confidence: sure

## Multiple hits per pass erase later notches before the pass limit
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Show all 100 passes of a clip with three hits per pass. The clip has 300 hit times, but the score stops drawing notches after the second hit on pass 67 even though all 100 passes fit below the 200-pass limit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Pass limit also applied to the total notch count
- confidence: sure

## A clip loses a hit exactly at the visible right boundary
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:38 (tickTimes)
- scenario: Show 1000 ms of a clip that continues for 1500 ms and has a hit at 1000 ms. Its notch disappears because the visible boundary is treated as an exclusive clip end. A header's tick at that same visible boundary is drawn.
- evidence: read
- severity: low
- fix:
- size: line
- cause: View clipping and clip termination share an exclusive comparison
- confidence: sure

## Simultaneous hits produce duplicate React keys
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:56 (Notches)
- scenario: Give a voice two named hit events at 100 ms. Both times are valid and produce paths keyed by 100. React warns about the duplicate keys and cannot reliably reconcile the notches when their times are edited.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Hit time used as a unique sibling key
- confidence: sure

## Gradient sampling can drop the last recorded color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Render a track with 240 samples where only the final sample is red. The stride is four, so sampling ends at index 236 and the gradient never shows the recorded final red. The final sample should remain a stop at its recorded time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Stride sampling does not preserve the terminal sample
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 10 findings, files read: 7 -->
