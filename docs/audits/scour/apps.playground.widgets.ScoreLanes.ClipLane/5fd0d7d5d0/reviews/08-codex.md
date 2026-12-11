## The loop-arrow hit box protrudes into the preceding row
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:42 (ClipHandles)
- scenario: In Arrangement Controls, set Lane Height to 16. At the right edge, the pulse loop arrow's 16-unit hit box starts 2 units above the pulse lane. A press in that strip of the wave lane can end the pulse loop. With a looping first voice, the same overlap lets its arrow take presses from the bottom of the ruler.
- evidence: read
- severity: low
- fix:
- size: function
- cause: centered fixed-size target overflows the minimum-height lane
- confidence: sure

## The clip menu offers hatch edits that motion clips cannot display or play
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:35 (menuItems)
- scenario: Select an ordinary motion voice in the playground score and choose Hatch both. The score offers and emits the edit, but clipOf always uses a null effective freeze for motions, and the menu still reports No hatch on reopening. The menu should expose hatch actions only when the voice supports them.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: clip model does not expose hatch availability
- confidence: sure

## The fade-in slider announces a different value from its drawn handle
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:61 (ClipHandles)
- scenario: A clip has a 1,200 ms fade-in but is cut 700 ms into its body, as in the group-cut handle test. Its handle and aria-valuenow are capped at 700 ms, but aria-valuetext announces 1,200 ms, above the slider's maximum of 700 ms. The accessible value text should report the same effective value as the handle and numeric slider value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: value text uses the requested fade while the slider uses the bounded fade
- confidence: sure

## Keyboard nudge can swallow the arrow key on an anchored clip
- where: apps/playground/src/widgets/ScoreLanes/keys.ts:14 (nudge)
- scenario: In Arrangement, focus the anchored spin body and press an arrow key. keyEdit calls nudge, which prevents the default action, before dragEdit refuses the locked body move. The key neither moves the clip nor performs the browser's ordinary arrow-key scrolling.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: keyboard decoder cancels the event before the caller knows whether it can edit
- confidence: sure

## A skipped clip can still show stagger and freeze as if it played
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:153 (ClipLane), apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:195 (ClipLane)
- scenario: Give a span member a stagger or freeze and let the span shed it. clipOf populates the spread and freeze fields and placeFrom marks it skipped without clearing them. The lane suppresses its track, ticks and handles but still draws the stagger bar or hatch, although the README describes the skipped member as an outline at its natural length.
- evidence: read
- severity: low
- fix:
- size: line
- cause: skipped checks omit the spread and hatch layers
- confidence: sure

## The story scrubber owns time outside blits
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub Arrangement or Groups in Forge. The harness sets a React state number, or writes a Forge arg in Controls, and uses that value as time. No named mix owns the playhead, so a debug-panel seek cannot move it and scrubbing never calls a blits seek, contrary to the demo rules in CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: story cursor uses local state and Forge args as the time source
- confidence: sure

## One keyboard move can strand the Groups story's cut clip
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:64 (editClips), apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:205 (MEMBERS)
- scenario: Focus settle in Groups and press Shift+Right. Its start moves from 3,300 to 4,300 ms, past the fixture's fixed 4,200 ms cut. Its body and handles disappear, the remaining label only selects or groups it, and the story offers no way to move it back. The edit should preserve a recoverable move target or constrain the move to the clip's playable interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: story commits a move past a fixed cut that removes the move target
- confidence: sure

## An any-join can lose its last independent dependency without the story rejecting the cycle
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:24 (editLink)
- scenario: In Arrangement Alt-drag wave's body to the right half of drift, then do the same from settle's body. Drift's end initially waits on either wave's end or settle's end. The first edit leaves settle as an escape. After the second, both ends wait through their starts on drift's end, so none of the three waits can resolve. editLink accepts the second edit because revisiting drift's end through wave's branch returns false and makes that branch look independent.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: recursive any-join traversal treats an active revisit as an escape
- confidence: sure

## Relinking a clip in the story leaves its placement unchanged
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:125 (useEdits)
- scenario: In Arrangement, Alt-drag wave's body to the right half of settle. The story draws a link from settle's end at 4,300 ms to wave's start, but wave still starts and draws at 0 ms. The documented after-link should place wave at settle's end.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: design
- cause: link edits change the connection drawing without feeding clip placement
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 9 findings, files read: 5 -->
