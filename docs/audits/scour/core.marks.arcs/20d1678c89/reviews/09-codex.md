## A fade can make a zero-hold active part appear
- where: src/engine/marks/arcs.ts:96 (shownPart)
- scenario: Cue a 100 ms enter and an active patch with hold 0, no exit and blend 40. Start a 100 ms fade at 90 ms. The active has zero weight before the fade, but shownPart selects it from the incoming blend anyway, and heldOf makes its segment infinite. The fade should carry the enter, which was supplying the pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade selection checks presence without checking segment length
- confidence: sure

## An open arc keeps every reduced-motion switch indefinitely
- where: src/engine/marks/arcs.ts:227 (settleArcs)
- scenario: Keep an arc with an open hold alive in a mix whose reduce callback follows a toggle, and sync after each change. Even without history, each switch copies and extends the arc's stilled array. A long-lived arc keeps an ever-growing log even when it has no part boundary whose answer could depend on it, as with a single active part and no blend.
- evidence: read
- severity: low
- fix:
- size: design
- cause: unbounded per-arc switch log
- confidence: sure

## An empty active part can retire the voice it replaces
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: On a running mix, cue a tagged donor for one subject, then cue an arc with no enter, hold 0, a fresh active spring with replaces set to the donor's tag and subjects set to that subject, and a finite exit on another channel. The active starts at local 0 for replacement validation, so the replacement removes the donor even though the active has zero share for its entire segment. A part that never contributes should leave the donor playing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement eligibility checks the start but ignores the empty segment
- confidence: sure

## A child can date a mark before its first forward crossing when its owner turns forward
- where: src/engine/marks/marks.ts:329 (insideOf)
- scenario: Cue an owner at rate -1 and seek 100. Give it a 300 ms child at local start 0, rate 1, seek 80 and a custom mark at 150. The child's clock starts at 180 and crosses 150 backward. At mix time 60, turn the owner forward, when the child reads 120. Its first forward crossing of 150 is mix time 90. markStart only detects a forward turn from the child's own initial rate, so insideOf takes the originOf path, which dates a position already passed at opening, instead of finding the forward crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial direction ignores the owner's clock
- confidence: likely

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 4 findings, files read: 3 -->
