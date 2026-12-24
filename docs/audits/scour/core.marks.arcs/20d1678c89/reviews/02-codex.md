## A throwing reduced-motion callback can leave a partially cued arc
- where: src/engine/marks/arc-cue.ts:139 (cueArc)
- scenario: Cue an arc with an enter and active part while the host's `reduce` callback succeeds for the owner and enter, then throws for the active. Each call to `cue` independently asks for reduced motion before taking its voice. The owner and enter have already joined the mix when `arc` throws, leaving the caller without a handle to the partial arc.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: separate commits for owner and parts with repeated callback reads
- confidence: sure

## A backdated fade can select an arc part that has already left
- where: src/engine/marks/arcs.ts:66 (arcFadePart)
- scenario: Without history, cue a 100 ms enter and a 300 ms active at rate 1 with no blend. Sync to 150, then call `fade({ at: 50, over: 200 })`. The historical calculation selects enter, which has retired. The fallback evaluates the current clock at the same old time, still 50, and selects enter again. The active is silenced immediately instead of supplying the fading pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing-part fallback samples the same cut time
- confidence: sure

## Arc part marks use stale reduced-motion settings between frames
- where: src/engine/marks/arcs.ts:219 (partEnd)
- scenario: Sync an arc with a 100 ms enter and 40 ms blend while motion is enabled. Turn on the host's reduced-motion setting without syncing, then query marks or place a cue anchored on the enter's end. The part cutoff still uses 120 because it reads the previous frame's flag. The current setting puts the handoff at 100, as the release path's current reduced-motion read does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mark prediction reads the frame cache outside a frame
- confidence: sure

## Named marks can be listed beyond a scheduled owner fade
- where: src/engine/marks/marks.ts:249 (insideOf)
- scenario: Cue a 300 ms child under an ordinary owner and give the child a custom mark at 200. Schedule the owner's zero-length fade for 100. The child's named mark still resolves to 200 before the fade fires, even though the owner retires the child at 100. The booker's ancestor cutoff already treats 100 as the limit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inner mark reachability checks the child and its arc part only
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 4 findings, files read: 3 -->
