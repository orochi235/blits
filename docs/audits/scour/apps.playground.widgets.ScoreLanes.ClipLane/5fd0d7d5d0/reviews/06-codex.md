## Rewiring the remaining escape from an any-join can leave a cycle in the story
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:25 (editLink)
- scenario: In Arrangement, Alt-drag wave's right edge to drift's end, then Alt-drag settle's right edge to wave's end. The first edit can resolve through drift's existing alternative of waiting for settle's end. The second edit removes that escape. While checking it, the walk returns false on revisiting wave's end through drift, so drift's any-join appears to have a way out and the story accepts three ends that now wait on one another.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a revisited dependency is counted as a resolvable branch
- confidence: sure

## A clip moved past the viewport cannot be brought back with the keyboard
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:129 (ClipLane)
- scenario: In Arrangement, focus a movable body such as wave and use Shift+Right until its start exceeds 6 s. Its polygon disappears. Tab to the fallback label and press Shift+Left. The label filters out the arrow, so the only remaining focus target for wave cannot move it back into view.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the fallback label forwards activation but drops body edit keys
- confidence: sure

## Expanding the score hides the sampled output of a waiting clip
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:98 (ClipLane)
- scenario: Set a voice to freeze before its cue and anchor its start to a missing name. The waiting-cue case in score-placed.test.ts shows that this anchor leaves the clip pending, and the engine links pending voices that freeze before so they can show their first frame. Once the score has sampled that output, the open lane still returns only the waiting label and discards the supplied trace. The closed lane can draw the same cached trace. The open lane should show the trace alongside the waiting label without drawing an authored body.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the pending branch bypasses rendering of the supplied track
- confidence: sure

## An open loop's hit area extends into the preceding lane at the minimum lane height
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:42 (ClipHandles)
- scenario: In Controls with Arrangement, set lane height to 16 and duration to 2250 ms. Pulse's 16-unit end-arrow hit rectangle starts two units above its lane. At score coordinates x=995 and one and a half units above the pulse lane, it covers wave's right-edge slider, so pressing there starts a pulse gesture while the pointer is still on wave's control.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed-height arrow centered in a body inset asymmetrically within the lane
- confidence: sure

## A displaced fade handle is clipped at the bottom of the score
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:29 (ClipHandles)
- scenario: In Controls with Arrangement, set duration to 3250 ms, label width to 300, and lane height to 16. Rewind's fade handles project about 6.8 units apart, so its fade-in handle moves down nine units. Its bottom reaches one unit past the score viewport because rewind is the last lane. Both handles should fit within the supported lane height.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collision offset is independent of available lane height
- confidence: sure

## Shortening the Controls score leaves the playhead control at a different time from the ruler
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:116 (usePlayhead)
- scenario: Leave the Controls playhead at its default 1300 ms and set duration to 1000 ms. The ruler shows 1000 ms, but the Playhead control still says 1300 ms. Scrubbing to the same visible position updates the control to 1000 ms. The control should show the effective cursor time after a duration edit as it does after a scrub.
- evidence: read
- severity: low
- fix:
- size: function
- cause: duration changes clamp only the rendered cursor
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 6 findings, files read: 5 -->
