## A large accepted feed size can hang the first step
- where: apps/stress/src/scenarios/feed/poisson.ts:8 (poisson)
- scenario: Run the feed with `--size 1e20`. The resulting per-frame mean is so large that subtracting 20 leaves it unchanged in floating-point arithmetic. The sampler loops before the feed can apply its 500-item capacity. The step should finish or reject the size.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: work scales with an unbounded mean and the chunk subtraction can stop making progress
- confidence: sure

## The browser feed advances on frame count, so playback speed depends on refresh rate
- where: apps/stress/src/scenarios/feed/scenario.ts:185 (advance)
- scenario: Open the feed on a 120 Hz display. The browser supplies one successive frame index per animation callback, and the feed advances the mix by 16.7 ms per callback. A 300 ms entrance takes about 150 ms of wall time. The browser demo should sync with the actual animation frame timestamp.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic frame time drives the browser mix
- confidence: sure

## The feed mix has no seek history for the debug panel
- where: apps/stress/src/scenarios/feed/scenario.ts:53 (feed)
- scenario: Open the feed with the debug panel, let it run, and try to seek backward. The mix is named but has no history option, so it cannot supply the recorded timeline required by CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history
- confidence: sure

## The CLI can miss broken completion promises for departures drained at the end
- where: apps/stress/src/scenarios/feed/scenario.ts:211 (check)
- scenario: If a handle becomes done in the final grace loop but its original done promise never settles, release removes it from leaving and adds it to awaiting. At check return, fewer than 60 frames have passed since that drop, so there is no finding. The CLI closes the scenario without another check. The same loop also reads doubled before callbacks queued by release can run.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/run.ts
- size: function
- cause: the grace window starts before the last drop and the check reads promise counters synchronously
- confidence: sure

## Departing bars stay opaque through the configured fade
- where: apps/stress/src/scenarios/feed/scenario.ts:27 (ITEM)
- scenario: Let an entrance finish and then let that item depart. The frozen entrance contributes alpha 1. The multiplicative channel scales a fading voice toward its rest of 1, so the bar stays fully opaque and disappears abruptly when it is removed. An item that departs mid-entrance can even brighten as its fade weight falls.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: opacity uses a channel with a fully opaque rest value
- confidence: sure

## A filtered-out item reappears when it departs
- where: apps/stress/src/scenarios/feed/scenario.ts:130 (depart)
- scenario: After the frame-360 filter hides an item, let the departure sampler pick it. Its row is already -1, but depart still adds it to leaving. Both drawing and trace reads append leaving items, so the hidden item can reappear as a red bar at its old position while it retires. Its lifecycle can still be checked without showing it again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the retirement queue is also the visible exit list
- confidence: sure

## The readout retains a departed row for one frame after its voice finishes
- where: apps/stress/src/scenarios/feed/scenario.ts:184 (advance)
- scenario: Read the feed immediately after the sync that finishes an item's fade. Release already ran and saw the handle as active, so read still packs the item into a row. With the entrance retired, its alpha reads as the channel rest of 1. The trace should omit the finished row, and the canvas should never draw it at rest opacity.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: retirement runs before sync while trace and canvas read after sync
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 7 findings, files read: 3 -->
