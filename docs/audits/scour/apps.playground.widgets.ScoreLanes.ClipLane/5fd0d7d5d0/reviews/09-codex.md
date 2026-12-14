## Moving a clip out of view removes its keyboard move controls
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:132 (ClipLane)
- scenario: In Controls, shorten the arrangement to 1000 ms, then tab to the offscreen settle clip. Arrow Left moves a focused clip body 100 ms earlier, but the offscreen label only forwards Enter and Space. A keyboard user cannot move this unlocked clip back into the score through its lane.
- evidence: read
- severity: medium
- size: line
- cause: offscreen label filters out edit keys
- confidence: sure

## A clipped fade-in reports two different values to assistive technology
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:60 (ClipHandles)
- scenario: In Groups, extend settle's fade-in to its 900 ms cut, then drag the unlocked clip 300 ms later. The fade room drops to 600 ms and the displayed handle and aria-valuenow clamp to that room, while aria-valuetext still announces 900 ms. The spoken handle position should agree with its displayed position.
- evidence: read
- severity: low
- size: line
- cause: value text uses the unclamped fade length
- confidence: sure

## The live score offers hatch edits on motion clips that never show a hatch
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:33 (menuItems)
- scenario: Select a motion clip in the playground and choose Hatch before. The edit path stores the freeze, but clipOf forces motion freeze to null, so no hatch appears and the reopened menu still indicates No hatch. The lane should expose hatch controls only when the clip supports them.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: hatch menu has no motion capability check
- confidence: sure

## The story cycle check accepts a deadlock through an any join
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:25 (editLink)
- scenario: In Arrangement, drift's end initially waits on either wave's end or settle's end. Alt-drag settle's end to drift's end, which is legal while wave can end independently. Then Alt-drag wave's end to drift's end. Now both alternatives require drift to end first, but the walk treats the revisit through settle as a way out and accepts the second edit. It should reject that edit.
- evidence: read
- severity: medium
- size: function
- cause: a recursive revisit is treated as a resolvable dependency
- confidence: sure

## Linking a start in the story leaves the clip unanchored
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:125 (useEdits)
- scenario: In Arrangement, Alt-drag wave's body onto the start half of settle. A dashed link appears, but wave stays at 0 ms and its body can still be dragged. The live score's equivalent edit anchors the start to settle and locks the body, as documented in the playground README.
- evidence: read
- severity: medium
- size: design
- cause: story stores edited links without applying their placement
- confidence: sure

## The score stories scrub a standalone cursor instead of a mix
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub the ruler in Arrangement or Groups, or change Playhead in Controls. The story writes React state or story args and moves the cursor without seeking a blits mix. CLAUDE.md requires demo scrubbing to seek a blits clock and the panel to be able to seek what the demo shows.
- evidence: read
- severity: low
- size: design
- cause: the story owns the playhead position
- confidence: sure

## Long clip labels spill into the time axis at supported label widths
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:119 (ClipLane)
- scenario: In Controls, set Label Width to 60 while viewing Arrangement. The rewind label, including its backward suffix, extends well past the label column. SVG text has no clipping or truncation here, so the label paints over the part of the lane reserved for the timeline.
- evidence: read
- severity: low
- size: function
- cause: lane labels ignore the available column width
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts
<!-- done: 7 findings, files read: 5 -->
