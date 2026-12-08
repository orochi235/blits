## The browser feed runs on a synthetic frame clock
- where: apps/stress/src/scenarios/feed/scenario.ts:185 (advance)
- scenario: Open the browser feed on a 120 Hz display or throttle its tab → each callback still advances the mix by 16.67 ms, and churn and reshuffling follow the callback count. The browser demo should use the mix's clock with the browser frame timestamp, as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: shared browser and deterministic runner time source
- confidence: sure

## Departures near the end can leave unresolved promises unreported
- where: apps/stress/src/scenarios/feed/scenario.ts:211 (check)
- scenario: A final-frame departure reaches handle state done and gets dropped several frames into the drain, but its done promise never resolves → the drain ends before the drop has aged 60 frames, leaving it in awaiting. The item has already been removed from leaving and the check can return success despite the documented done deadline.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drain starts at departure but deadline starts at drop
- confidence: sure

## An accepted size can make the Poisson sampler loop forever
- where: apps/stress/src/scenarios/feed/poisson.ts:9 (poisson)
- scenario: Run feed with --size 1e308, which the flags parser accepts → the mean calculation overflows and the first sample subtracts 20 from Infinity indefinitely. A finite mean large enough that subtracting 20 rounds back to the same value also hangs. The scenario should terminate or reject unsupported sizes.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: unchecked mean and non-progressing subtraction
- confidence: sure

## Mature feed bars stay opaque throughout their exit
- where: apps/stress/src/scenarios/feed/scenario.ts:27 (ITEM)
- scenario: Let an item finish its entrance, then depart it → its frozen alpha is 1, and the multiplicative channel scales toward 1 as the handle's weight falls. The red departure bar stays fully opaque for the entire fade and disappears at release. A young item's factor below 1 can even rise during the fade.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: opacity rests at the multiplicative identity
- confidence: sure

## Departing filtered items reappear as red bars
- where: apps/stress/src/scenarios/feed/scenario.ts:130 (depart)
- scenario: The periodic filter hides an older item that already has a spring record, then random departure selects it from all → it is pushed into leaving regardless of its row. draw includes it and paints a red bar at the spring's retained position even though the item was already off the visible list.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the rendered exit list doubles as the cleanup queue
- confidence: sure

## Cleanup can hide two done resolutions from the report
- where: apps/stress/src/scenarios/feed/scenario.ts:225 (check)
- scenario: If an engine regression swaps a departing handle's done promise during the final drain and resolves both promises, release subscribes to the second one but check reads doubled in the same synchronous call. The callbacks execute after the finding list has already been returned and written.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts, apps/stress/src/scenario.ts
- size: design
- cause: promise assertions precede the final microtask checkpoint
- confidence: sure

## The feed mix does not request seek history
- where: apps/stress/src/scenarios/feed/scenario.ts:53 (feed)
- scenario: Load the stress feed without a debug registry supplying default history → the named mix has no history configured. It does not provide the history CLAUDE.md requires for the demo's panel to seek.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted mix history
- confidence: sure

## Changing the visible count jumps every bar outside the spring
- where: apps/stress/src/scenarios/feed/view.ts:18 (draw)
- scenario: Filter a 400-row list to about 270 in a 400 px canvas → an unchanged spring position of 4,000 is drawn at roughly 199 px before filtering and 295 px after. The frame renderer changes the position of active and leaving bars immediately, bypassing the spring and violating the demo motion rule in CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: design
- cause: live row count changes the drawing scale
- confidence: sure

## The capacity limit defeats the requested churn rate at larger sizes
- where: apps/stress/src/scenarios/feed/scenario.ts:175 (advance)
- scenario: Run feed at size 10 after warmup → the README's 1,000 departures per second would occupy about 200 of the 500 slots during the 200 ms fade alone. Near the 400-item target, arrivals are silently discarded as the cap fills. As active population falls below target, the departure controller reduces its sampling rate too, so the run does not exercise the requested load.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed capacity includes in-flight departures
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 9 findings, files read: 3 -->
