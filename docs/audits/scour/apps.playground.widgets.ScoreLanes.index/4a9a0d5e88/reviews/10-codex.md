## Shortening a placed clip leaves its preview at the old out mark
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:8 (clipEdit)
- scenario: Drag a placed, editable two-pass voice down to one pass in the playground. The preview retains the two-pass `marks.out`, which `outOf` uses as a lower bound, so the bar and end handle stay at the old end until the release recompiles the voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: authored placement marks survive speculative pass changes
- confidence: sure

## Moving a placed clip can stretch the drag preview instead of translating it
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:7 (clipEdit)
- scenario: Drag a freely placed one-second voice left by 300 ms. Its visible start and pass boundary move left, but its original absolute out mark holds the fade and bar end in place. The link renderer already adds the move delta to explicit mark endpoints, so a link to the out mark can detach from the fade it identifies.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: preview mixes translated geometry with original absolute marks
- confidence: sure

## Home cannot clear an unbounded fade
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:101 (limitEdit)
- scenario: Focus the wave clip's fade-out control in the Arrangement story and press Home. The fade has a legal minimum of zero, but Home is ignored because the upper bound is infinite. Arrow keys can reach zero on the same control.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum edit requires a finite maximum
- confidence: sure

## Links can be dropped on waiting clips with no visible bar
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:119 (useGesture)
- scenario: While a voice is waiting for placement, Alt-drag a link from a visible voice and release in the waiting voice's blank time lane. Pending clips keep placeholder timing, so the hit test can submit a link there even though the clip renderer hides the bar and the link renderer suppresses its endpoint. Pending headers are already excluded from the same test.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: link hit test includes pending clips
- confidence: sure

## Link hit testing ignores the displayed start of a nested header
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:123 (useGesture)
- scenario: A nested group whose owner exposes it late has an entry later than its start. Releasing a link in the empty part of the lane between start and entry registers a hit. Alt-pressing near the visible left edge can also choose the end if the hidden lead-in is longer than the visible remainder.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link hit testing uses authored spans instead of visible spans
- confidence: sure

## A nested header restarts its incoming fade at the visible entry
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:126 (headerExtent)
- scenario: An owner exposes a nested header after the nested group's incoming fade started. At entry the header should show the height already reached, but the polygon calculates the fade from entry and draws it at zero there. An entry after the fade completed still draws a new rise.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: header extent omits the original fade origin
- confidence: sure

## Placed links to waiting headers can draw against placeholder edges
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:102 (edgeAt)
- scenario: A displayed dependency names a group still waiting for placement. Its header bar is hidden, but an unmarked endpoint falls back to the header's placeholder start or to the right edge of the score for an open end. The resulting connector points into the empty lane. A waiting clip in the same position suppresses its connector.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint visibility check covers only clips
- confidence: sure

## Open score gestures can be canceled by touch scrolling
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:127 (Lanes)
- scenario: On a phone, drag a clip label vertically to another lane in the scrollable playground. The open SVG allows browser panning, so the browser can scroll and send pointercancel before the group drop commits, even though the score captured the pointer. The collapsed strips already disable the competing browser gesture.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: line
- cause: open gesture surface leaves browser panning enabled
- confidence: likely

## A drag past the group cut previews a disappearing clip
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:16 (dragEdit)
- scenario: In the Groups story, drag the unlocked settle clip past its 4200 ms cut. The preview starts after its end and the bar disappears. Releasing at that same point commits a start of 4199 ms via the story's edit clamp, so the preview never shows the position the drop actually produces.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: group cut clamp only runs on commit
- confidence: sure

## A cached interrupted fade overrides its edited fade-in during the drag
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:12 (clipEdit)
- scenario: Shorten the fade-in of a placed voice whose outgoing fade previously interrupted its rise. The preview changes the handle's value, but retains the original peak time and weight. The polygon takes the peak branch and ignores the new fade-in, even when it is dragged to zero. Releasing rebuilds the voice and updates the bar.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: fade edit retains a peak derived from the prior fade
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 10 findings, files read: 6 -->
