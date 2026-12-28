## Fading an arc can bring in an active part with a zero hold
- where: src/engine/marks/arcs.ts:96 (shownPart)
- scenario: Cue a 200 ms enter, a visible active patch, no exit, hold 0, and blend 100. At 175 ms only the enter shows. Fade the arc over 300 ms. The nominal active blend makes shownPart select the empty active segment, and extending the hold makes that segment visible during the fade. The fade should carry the enter that was actually showing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade selection tests part presence and time without checking whether its segment has a positive length
- confidence: sure

## A staggered enter keeps moving during a hold with no active
- where: src/engine/marks/arcs.ts:61 (stopOf)
- scenario: Cue a 100 ms enter patch with a 50 ms subject stagger, a 300 ms hold, and no active. At 100 ms the staggered subject is midway through the patch. It continues to move through 150 ms during the hold, although the enter's pose should hold from 100 ms. The cutoff only compares the unstaggered span with the enter boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold cutoff ignores subject delays
- confidence: sure

## A long-lived arc accumulates every reduced-motion toggle
- where: src/engine/marks/arcs.ts:223 (settleArcs)
- scenario: Keep an open arc playing on a mix with a reduce callback that switches between full and reduced motion. Even without history, each observed switch allocates an array containing the entire prior switch log plus one timestamp. The open arc can run indefinitely and accumulate an unbounded log, including after all its blends are over.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: append-only per-arc motion preference log
- confidence: sure

## A second reversal erases a custom mark already reached forward
- where: src/engine/marks/marks.ts:346 (markStart)
- scenario: Cue a 100 ms patch at mix time 0 with seek 80, rate -1 and a custom mark at 50. At mix time 40 turn it forward, then sync to 60. The mark was reached forward at mix time 50. Set its rate to -1 again at 60 and read marks. markStart now uses the original elapsed 80 because the voice currently runs backward, so markElapsed skips the only pass. The already reached mark should still be listed at 50.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial backward leg inferred from current direction
- confidence: sure

## A zero-length enter can replace a visible voice without ever showing
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: After syncing, cue and probe a tagged moving voice. Cue an arc with a fresh spring in its enter, naming the same subject with replaces set to that tag and duration 0, followed by a positive-length active part. The enter passes replacement preflight because it starts at the cue, and joining it removes the donor. The enter has zero weight for its entire segment, so the donor is removed without the spring ever taking over on screen.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement eligibility checks the start time without checking for a playable segment
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 5 findings, files read: 3 -->
