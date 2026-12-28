## Fading an arc can switch to an exit that has zero visibility
- where: src/engine/marks/arcs.ts:96 (shownPart)
- scenario: Cue an active lasting 200 ms and an exit with an explicit duration of 0, with a 100 ms blend. At 170 ms the exit has zero weight because its segment is empty. Fade for 200 ms at that point. The fade treats the exit as already visible, keeps the old timeline, and retires the arc at 200 ms. The visible active should carry the fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade classification ignores empty segments
- confidence: sure

## An open arc keeps an unbounded log of reduced-motion changes
- where: src/engine/marks/arcs.ts:227 (settleArcs)
- scenario: Keep an ambient active arc open and drive its mix with a mutable `reduce` callback. Every toggle appends a timestamp and copies the existing array, including on a mix without history and an active-only arc without blend boundaries. Both the retained array and the work per toggle grow over the entire lifetime of the arc.
- evidence: read
- severity: low
- fix:
- size: design
- cause: per-arc toggle log has no retention limit
- confidence: sure

## An arc part that cannot play can still take out the voice it replaces
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: After syncing, cue a tagged motion for a named subject. Cue an arc with no enter, a replacing spring for that subject as its active, `hold: 0`, and a finite exit. The active is placed at 0 so the replacement check passes and the donor loses its subject immediately. The active has an empty segment and never contributes. A part skipped by the arc should leave the donor alone.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement validation checks cue position without checking the part's playable interval
- confidence: sure

## Marks publish a start for a pending arc whose scheduled fade cancels it
- where: src/engine/marks/marks.ts:51 (listedMarkOf)
- scenario: After syncing at 0, cue a named top-level arc to start at 500 ms and schedule its fade at 400 ms over 50 ms. Before the fade, the mark list advertises its start at 500 even though the same list puts its end at 450. The arc retires without beginning, and its advertised start disappears. A pending arc already scheduled to finish before its start should have no listed start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending-start filter checks owner limits without checking the voice's own scheduled cancellation
- confidence: sure

## Files read
src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 4 findings, files read: 3 -->
