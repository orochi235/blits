## A subgroup's fade is drawn as if it finishes at an enclosing hard cutoff
- where: apps/playground/src/blits/scoreHeaders.ts:46 (headerOf)
- scenario: Give a subgroup a linear 400 ms fade out anchored to begin at 400 ms, with a still-playing member and an enclosing owner that ends abruptly at 600 ms. The subgroup's placed end is clipped to 600 ms, so the header draws a 200 ms fade reaching zero there. The subgroup's own fade is only halfway through when the owner cuts it.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: clipped end used to infer fade duration
- confidence: sure

## Future announcements appear at the playhead while the transport is paused
- where: apps/playground/src/blits/placed.ts:47 (placedAnnouncements)
- scenario: Author a host announcement at 1000 ms, anchor a voice to it, and pause at 200 ms before the announcement. The score puts the announcement line at 200 ms and the Timing tab reports that score position. The engine leaves the future announcement's placement unresolved while the clock is stopped, so the anchored voice is still waiting.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/blits/timingLive.ts, src/types/transport.ts
- size: design
- cause: transport clock sample used as announcement placement
- confidence: sure

## A group fade disappears on a member that naturally ends at the same time
- where: apps/playground/src/blits/score.ts:87 (clipsOf)
- scenario: Put a single 400 ms pass with no fade inside an owner whose fade starts at 200 ms and ends at 400 ms. The score gives the clip a group cut at 400 ms, but the clip renderer ignores cuts at its own end, so the clip stays at full height through the owner's fade. The member's weight falls with the owner over those last 200 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: line
- cause: clip rendering drops equal-end group cuts
- confidence: sure

## A clip under a stopped owner can be dragged even though its position cannot move
- where: apps/playground/src/blits/score.ts:84 (clipsOf)
- scenario: A rate-zero owner starts at 100 ms with a seek into its unanchored child's first pass. Drag the child's visible bar later. The score previews the move, then the bar snaps back on release because startOf multiplies the requested movement by the owner's zero rate. A clip whose score-time position is fixed by that owner should refuse the body drag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: zero owner rate omitted from the clip's move lock
- confidence: sure

## Files read
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 4 findings, files read: 4 -->
