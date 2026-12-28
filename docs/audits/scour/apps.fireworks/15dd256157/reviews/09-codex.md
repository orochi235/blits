## A pending replay beat can launch after the user rewinds and turns auto off
- where: apps/fireworks/src/launch.ts:94 (pace)
- scenario: Seek into a previously played auto pass and advance across the beat on a frame before the original launch timestamp. The launcher adds the beat to owed and waits for the tape's cue. Seek back before the beat and turn keep launching off, cutting the tape. Nothing clears owed on the rewind, so the launcher can still cue a shell for the abandoned beat once the old cue is gone, despite auto being off on the new branch.
- evidence: read
- severity: medium
- size: function
- cause: pending beat queue survives rewinds and branches
- confidence: likely

## Replaying an entire flight between frames can launch a second shell for its beat
- where: apps/fireworks/src/launch.ts:103 (pace)
- scenario: Replay an auto beat on a frame just before its original launch timestamp, so it enters owed. Stall the foreground page long enough for the next sync to replay the taped launch and advance past the end of its bloom. The original bloom is now done and m.voices() excludes it. The launcher mistakes that for a cue cut off the tape and launches another shell.
- evidence: read
- severity: medium
- size: function
- cause: live voice membership used as proof that a tape cue replayed
- confidence: sure

## Keep launching skips passes on stalled frames
- where: apps/fireworks/src/show.ts:103 (pace)
- scenario: With speed at 2×, a one-second foreground frame stall can move through more than two 800 ms passes of the pacer. Its next probe only considers the current pass and the last observed pass if adjacent. A fully crossed pass in between sends no launch, despite the one-launch-per-pass contract.
- evidence: read
- severity: medium
- size: function
- cause: beat catch-up only handles adjacent passes
- confidence: sure

## A final volley leaves excess audio graphs connected indefinitely
- where: apps/fireworks/src/sound.ts:130 (burstFor)
- scenario: Click Launch rapidly enough to get more than six overlapping bursts, then turn keep launching off before they finish. The cleanup loop only runs when a subsequent hit requests a burst without an existing owner. Once the volley ends, the excess synths, filters and panners remain connected and retain their shell owners, even though none is ringing and the pool promises to shrink to six.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts
- size: function
- cause: idle pool cleanup depends on later hit allocation
- confidence: sure

## The speed thumb can stay in drag mode after a window switch
- where: apps/fireworks/src/main.ts:46 (rate pointer handlers)
- scenario: Start dragging the speed slider, switch windows while holding the mouse, then release in the other window. If the page receives neither pointerup nor pointercancel, dragging stays true after returning. A panel change or seek then updates the numeric readout while the thumb stays at its previous setting until another pointer release on the page.
- evidence: read
- severity: low
- size: line
- cause: no drag reset on blur
- confidence: likely

## The start sequence can leave audio running in a hidden tab
- where: apps/fireworks/src/main.ts:75 (start click handler)
- scenario: Click Start and switch tabs before the asynchronous audio resume finishes. If the visibilitychange occurs during the await, the handler misses the transition and never suspends the newly resumed context. The tab can run audio with no show frames until the next visibility change.
- evidence: read
- severity: low
- size: function
- cause: visibility listener installed after resume with no initial state check
- confidence: sure

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 6 findings, files read: 7 -->
