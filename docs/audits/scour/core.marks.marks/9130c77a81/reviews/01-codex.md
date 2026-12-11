## An arc part’s end mark moves when a frame crosses the whole arc
- where: src/engine/marks/marks.ts:94 (markOf)
- scenario: Cue a 100 ms enter and a 300 ms active part with zero blend. The enter’s end mark is initially 100, as limited by partEnd. Sync directly to 450. settleArcs retires the arc at 400 before processing earlier part boundaries, and retire gives the enter the arc’s doneAt of 400. The enter’s end now reports 400 if retained. Syncing through 100 with no history retires the enter at 100 instead. With history even the intermediate sync keeps the enter attached until 400 and the same mark moves.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/engine/voice/fade.ts
- size: function
- cause: owner teardown stamps retained parts with the owner’s completion time
- confidence: sure

## Reversing a live arc cannot replay a part that already left
- where: src/engine/marks/arcs.ts:168 (settleArcs)
- scenario: Without history, cue a 100 ms enter and a 300 ms active part, sync to 150, set the arc handle’s rate to -1, and sync to 225. The arc is live and its local clock is at 75. The active part has zero weight there and the enter was retired at 100, so the sample goes to rest instead of showing the enter again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: irreversible part retirement before a reversible owner completes
- confidence: sure

## Pausing during an exit moves the arc’s reached coast and out marks
- where: src/engine/marks/arcs.ts:222 (arcMark)
- scenario: Cue a 100 ms active part and a 100 ms exit. Sync to 150 and pause the arc with rate = 0. Its coast and out marks change from 100 to 150 even though it began the exit at 100. timeWith on the stopped clock returns the new anchor time for an elapsed position it has already passed. The historical crossing is consulted only for fades begun in the exit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reached transition resolved against the current clock segment
- confidence: sure

## A zero-hold active part lists marks even though it never plays
- where: src/engine/marks/arcs.ts:189 (partEnd)
- scenario: Cue a 100 ms enter, an active patch with a custom mark 10 ms into its pass, a 100 ms exit, hold: 0, and blend: 40. rampOf gives the zero-width active segment no weight at any time, but partEnd allows it through 120, so markOf lists the active mark at 110. A cue or booker can trigger from a part that contributes no pose.
- evidence: read
- severity: low
- fix: src/engine/marks/marks.ts
- size: function
- cause: mark cutoff includes a blend tail for a segment with no ramp
- confidence: sure

## A replacement part can fail after its arc owner has already been cued
- where: src/engine/marks/arc-cue.ts:86 (cueArc)
- scenario: Start an ordinary owner, let it advance to 100, and set its rate to -1. Cue an arc under that owner with a fresh spring enter part, explicit duration, subjects, and replaces, using the default start at the parent’s current reading. The preflight accepts the exact start because it ignores clock direction. The real child cue checks startsOn, which refuses equality while the owning clock runs backward. The call throws after the arc owner was created, with no handle returned to the caller.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement preflight and cue disagree at a backward start boundary
- confidence: sure

## Scheduling an early fade leaves later marks of the continuing part hidden
- where: src/engine/marks/arcs.ts:188 (partEnd)
- scenario: Cue a 300 ms active patch with loop: false and a custom mark at 150, hold it for 100 ms, and give the arc an exit. Schedule a fade at 50 over 300. The planned fade skips the exit and lets the active patch continue through the mark at 150. A marks query after scheduling omits it because partEnd still caps the active part at 100. The mark only appears once the fade begins, so an ahead-of-time read of the fixed plan misses it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: part cutoff applies scheduled exit suppression without applying the matching hold extension
- confidence: sure

## Files read
src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 6 findings, files read: 4 -->
