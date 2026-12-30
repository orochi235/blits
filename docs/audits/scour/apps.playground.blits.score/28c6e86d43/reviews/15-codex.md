## A joined end anchor can make the drag preview move a cut that stays fixed
- where: apps/playground/src/blits/score.ts:107 (endMoves)
- scenario: Give A three 400 ms passes and an end anchor of `{ all: [{ after: "follower" }, { after: "fixed" }] }`. Let Follower start with A and end after 400 ms, and Fixed end at 600 ms. Drag A from 0 to 100 ms. Fixed still controls the join at 600 ms after the edit, but endMoves sees Follower's dependency and tells the preview to shift the cut to 700 ms. The preview should keep the cut at 600 ms while Fixed controls it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a dependency is treated as proof that the resolved join translates with the start
- confidence: sure

## An enclosing hard cut removes an inner group's fade already in progress
- where: apps/playground/src/blits/scoreHeaders.ts:57 (headerOf)
- scenario: Put an inner owner with a long-running member under an outer owner that snaps off at 600 ms. Give the inner owner a 1,000 ms fade in and a 400 ms fade out anchored to start at 400 ms. The inner group begins to fade at 400 ms and is cut off partway through that fade at 600 ms. The inner header replaces its fade with the outer owner's zero-length fade and deletes the reversal at 400 ms. It should show the inner fade up to the cut.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: an ancestor's cutoff replaces the inner envelope instead of truncating it
- confidence: sure

## The score prevents extending the last clip in a span with no duration
- where: apps/playground/src/blits/scoreHeaders.ts:41 (headerOf)
- scenario: Use a span with no duration, as in the anchors preset, and give it one 400 ms clip set to one pass. The fit ends the span at 400 ms, so the header and cut both end there. The header marks only plain owners as ending with their members, so the clip's end control treats 400 ms as a fixed ceiling. Dragging the end to 800 ms produces no edit even though a two-pass clip fits the span and moves its end to 800 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a span's fitted end is classified as fixed even without a finite budget
- confidence: sure

## A subgroup canceled before its start still gets a bar
- where: apps/playground/src/blits/scoreHeaders.ts:71 (headerOf)
- scenario: Give an outer owner a hard end at 300 ms and cue an inner owner at 1,000 ms under it. Timing can still give the inner owner's planned interval in `plays`, but gives no `shows` interval. The header takes that planned start, clamps its end to 300 ms, and leaves it drawable. The lane gives the inverted interval its minimum four-pixel bar at 1,000 ms, where the subgroup can never open. The lane should remain available with no playable bar.
- evidence: read
- severity: low
- fix:
- size: function
- cause: header visibility falls back to planned timing for a subgroup that cannot open
- confidence: likely

## Files read

apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 4 findings, files read: 4 -->
