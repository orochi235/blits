## The kiosk preview advances the simulated clock by one fixed step per browser callback
- where: apps/stress/src/scenarios/kiosk/scenario.ts:126 (step)
- scenario: Open the kiosk on a 120 Hz display → each browser callback advances the synthetic host clock by 16.67 ms, so a 20-second burst interval takes about 10 seconds on screen. The preview should sync from the actual host timestamp while the headless soak can continue supplying synthetic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/kiosk/scenario.ts, apps/stress/src/scenario.ts, apps/stress/src/main.ts
- size: design
- cause: simulated frame index used as the preview's host clock
- confidence: sure

## The kiosk wall mix does not keep seekable history
- where: apps/stress/src/scenarios/kiosk/scenario.ts:30 (kiosk)
- scenario: Run the kiosk and try to scrub its wall mix back before the last pattern swap → the mix was created without history or a tape, so Blits cannot reconstruct and seek to that state as the demo rules require.
- evidence: read
- severity: medium
- size: function
- cause: missing history with a tape on the wall mix
- confidence: sure

## A zero-frame run reports missing show output as drift
- where: apps/stress/src/scenarios/kiosk/scenario.ts:159 (check)
- scenario: Run with a positive size small enough to round to zero frames, such as 0.000001 → settle sets halted before stepping frame zero, so the clock cues but the wall never starts a show. The unconditional checkpoint compares the empty wall against a playing show and reports drift. It also increments checks, preventing the intended undecided finding for a run with no valid drift check.
- evidence: read
- severity: low
- size: function
- cause: forced checkpoint without checking that a show started
- confidence: sure

## The outgoing show starts fading one frame before the incoming show
- where: apps/stress/src/scenarios/kiosk/scenario.ts:49 (show)
- scenario: At the first swap on frame 18000, the untimed fade starts at the mix's last synced time on frame 17999, while the incoming show starts at the host timestamp for frame 18000. The equal-length ramps are staggered by 16.67 ms instead of starting together, so the old show is already dimming when the new show enters at zero weight.
- evidence: read
- severity: low
- size: line
- cause: fade anchored to the previous sync while cue is scheduled at the next sync
- confidence: sure

## Fixed tile gutters make the wall disappear or overlap in a shallow canvas
- where: apps/stress/src/scenarios/kiosk/view.ts:18 (draw)
- scenario: Resize the stage to 250 by 8 CSS pixels → tiling gives 250 columns by 8 rows, so the one-pixel gutter subtracts the entire width and height of each tile and the wall draws nothing. With smaller cells the negative rectangle dimensions draw back into neighboring space. The gutter should shrink with its cell.
- evidence: read
- severity: low
- size: function
- cause: gutter subtraction assumes cells are larger than one CSS pixel
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 5 findings, files read: 3 -->
