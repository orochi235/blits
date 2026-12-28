## Fading an arc during its enter can bring in a zero-hold active part
- where: src/engine/marks/arcs.ts:96 (shownPart)
- scenario: Cue a 100 ms enter and an active patch with hold 0, no exit, and blend 40. At 90 ms the active has zero weight because its segment is empty. Fade over 100 ms at that point. The classifier selects the active based on the nominal blend start at 80 ms, then heldOf extends the empty segment to infinity. The active comes in during the fade even though only the enter had shown at the cut.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade classification ignores empty segments
- confidence: sure

## An open arc retains every reduced-motion toggle for its entire lifetime
- where: src/engine/marks/arcs.ts:227 (settleArcs)
- scenario: Keep an arc with hold 'open' alive and let a host's reduced-motion callback change during successive syncs, with history disabled or with a bounded history window. Every toggle copies and extends the arc's stilled array, including toggles long after the enter handoff. Memory grows with the total number of toggles and the work of copying the array grows on every toggle.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts, src/engine/history/census.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: unbounded per-arc motion preference log
- confidence: sure

## An active part with no hold can replace a playing voice
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: After a tagged donor has started moving a subject, cue an arc with no enter, hold 0, a replacing spring as its active and a nonempty exit on a different channel. The active passes the immediate-start check at elapsed 0 and the cue takes the subject out of the donor. The active segment is empty and contributes no pose at any time, so the donor disappears despite the replacement never showing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement eligibility checks start but ignores segment length
- confidence: sure

## A scheduled fade before a pending cue still publishes the cue's start
- where: src/engine/marks/marks.ts:51 (listedMarkOf)
- scenario: After sync(0), cue a voice at 100 ms and schedule fade({ at: 50, over: 0 }). Before syncing to 50, marks still includes the voice's start at 100. At 50 the pending voice is canceled without starting, and the start disappears. The published list should already omit this start, just as it does for a pending voice whose owner is scheduled to take it out before its cue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending start checks owner cutoff but ignores its own fade
- confidence: sure

## A voice that starts backward can move a reached custom mark to a later crossing
- where: src/engine/marks/marks.ts:330 (insideOf)
- scenario: Cue a 100 ms patch at rate -1 with seek 80 and a custom mark at 50. At mix time 40 switch to rate 1, at 60 switch to -1, at 80 switch to 1, and sync to 100, all with history. The clock first crosses 50 going forward at mix time 50, then crosses it going forward again at 90. The turnedForward path uses crossing, which returns the last matching crossing, so the same mark moves to 90.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: last crossing used for a first-reach mark
- confidence: sure

## Files read
src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 5 findings, files read: 3 -->
