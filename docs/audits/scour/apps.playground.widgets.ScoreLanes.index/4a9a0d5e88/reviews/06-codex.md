## Alt-drag can link to a clip that is waiting for placement
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:120 (onUp)
- scenario: Alt-drag a visible clip's start or end across the lane of a pending clip and release inside its nominal time span. The pending clip has no visible bar or link endpoint, yet the drop emits an edit targeting it. The equivalent drop on a pending header is rejected.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clip hit spans include pending rows
- confidence: sure

## A link dropped on a header's visible entry can miss the header
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:123 (onUp)
- scenario: Drop a link on a header whose clock can reach 500 ms but whose start is 1000 ms, in the visible part of its bar at 750 ms. The header is drawn from its entry, but the hit test starts at 1000 ms and silently discards the drop. The minimum-width bar for an instantaneous header similarly draws a region outside its hit span.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drop spans use raw header times instead of the rendered extent
- confidence: sure

## Choosing a hatch leaves the clip's explicit hatch and the rendered hatch out of sync
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:14 (clipEdit)
- scenario: Apply the story edit for “Hatch after” to a clip with explicit hatch `before`. The flags switch to after, but `hatchOf` still returns before from the preserved explicit field, so reopening the menu shows the old choice. Clearing the hatch has the same mismatch.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hatch edit only updates the rendered flags
- confidence: sure

## Open-score scrubbing is canceled by the browser's touch pan
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:124 (Lanes)
- scenario: On a touch screen, begin scrubbing the open ruler and move diagonally far enough to start scrolling the page. The browser can claim the gesture and dispatch pointercancel even though the SVG captured the pointer. Scrubbing stops before the finger reaches its destination. The collapsed score already disables browser touch actions.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: line
- cause: open score leaves native touch gestures enabled on its drag surfaces
- confidence: sure

## Shortening a clip during a drag can leave the old engine out mark pinning its end
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:8 (clipEdit)
- scenario: Shorten a normal compiled two-pass clip with a placed out at 2000 ms to one 1000 ms pass. The preview retains the out mark at 2000 ms, and outOf takes the maximum of that mark and the new pass end, so the clip outline and end handle stay at the old end until the edit commits and recompiles. The preview should move the end as the pass count changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview preserves derived placement after changing the pass count
- confidence: sure

## Moving a compiled clip previews its old fade timing
- where: apps/playground/src/widgets/ScoreLanes/clip-edit.ts:7 (clipEdit)
- scenario: Move an unanchored clip with a placed start at 1000 ms and a 300 ms fade-in to 2000 ms. The preview changes start but keeps marks.start at 1000 ms. fadeStart uses that old cue, so the outline begins at full weight instead of showing the same fade shifted with the clip. Links to placed marks already apply a move delta, so the link can move while the fade geometry still uses the old times.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: move preview translates only start
- confidence: sure

## A header entering partway through its fade redraws the fade from zero
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:126 (headerExtent)
- scenario: A nested header cued at 1000 ms has a 400 ms fade-in and first becomes visible at 1200 ms. The header extent starts at entry but omits fadeFrom, so the polygon starts at zero weight at 1200 ms and reaches full weight at 1600 ms. The visible portion of a linear fade should start halfway up and finish at 1400 ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: visible entry is used as the fade origin
- confidence: sure

## A long fade-in cannot be cleared with Home while the clip is open-ended
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:102 (limitEdit)
- scenario: Give the open-ended pulse in the Arrangement story a fade-in, focus that handle, and press Home. The control has a minimum of zero, but pressing Home emits no edit because the maximum is unbounded. A finite clip's fade-in resets to zero with the same key. The fade-out control has the same issue because its maximum is always unbounded.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum edit incorrectly requires a finite maximum
- confidence: sure

## A secondary pointer can clear selection during an active drag
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:136 (Lanes)
- scenario: Begin dragging a clip with one finger, then touch a blank part of the SVG with another. The move, up and cancel handlers ignore the second pointer, but the root pointerdown calls onSelect(null) unconditionally and removes the selection while the first pointer still holds the gesture.
- evidence: read
- severity: low
- fix:
- size: line
- cause: background press bypasses gesture ownership
- confidence: sure

## A clip under a group cut disappears during a drag and jumps back on release
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:15 (dragEdit)
- scenario: In the Groups story, drag the movable settle clip from 3300 ms past its group's 4200 ms cut. The preview accepts a start after the visible end and its polygon disappears. Releasing clamps the start to 4199 ms in the story's commit handler, so the clip jumps back. The preview and commit should use the same move limit.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: the group cut constrains committed moves only
- confidence: sure

## Links to a pending header are drawn against a bar that is hidden
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:103 (edgeAt)
- scenario: Open a composition with a group waiting on a start anchor and a display link from that group to a placed voice. HeaderLane hides the pending group's bar, yet edgeAt resolves the group through its nominal start and draws the link into the empty lane. A pending clip in the same state has its endpoint suppressed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint visibility checks the clip but omits the header
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/clip-edit.ts
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 11 findings, files read: 6 -->
