## A finite CLI size can hang the feed in the Poisson sampler
- where: apps/stress/src/scenarios/feed/poisson.ts:9 (poisson)
- scenario: Run feed with `--size 1e20`, which the CLI accepts as finite and positive. On the first frame the mean is about 1.67e20, so subtracting a chunk of 20 rounds back to the same value and the sampler never returns. An accepted size should advance or be rejected promptly.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: unbounded chunk loop with non-progressing floating-point subtraction
- confidence: sure

## The browser feed clock runs at the display refresh rate
- where: apps/stress/src/scenarios/feed/scenario.ts:185 (advance)
- scenario: Open the browser feed at 120 Hz. The host calls one step per animation frame and feed advances the mix by 16.67 ms per step, so a 200 ms fade takes about 100 ms of wall time. The demo should sync using the host timestamp and let the mix own elapsed time.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic benchmark clock reused by the browser demo
- confidence: sure

## The feed mix lacks the history required for panel scrubbing
- where: apps/stress/src/scenarios/feed/scenario.ts:53 (feed)
- scenario: Open feed with the debug panel and try to seek the mix backward after a departure. The mix is constructed without the history that CLAUDE.md requires for panel seeking.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: line
- cause: omitted mix history option
- confidence: sure

## The final drain counts frames without letting done handlers run
- where: apps/stress/src/scenarios/feed/scenario.ts:211 (check)
- scenario: End a CLI run with an entrance still fading after departure. Its fade completes and the item is dropped during the synchronous drain, but the promise callback in `hook` cannot run until the drain and findings collection return. That drop is also too recent to pass the strict `> 60` deadline in the remaining drain frames, so a promise that never settles escapes the check. The drain should yield between frames as the regular runner does and cover the full grace period after the last drop.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/run.ts
- size: design
- cause: synchronous drain timed from departure instead of drop
- confidence: sure

## Departures reveal filtered items at the top of the feed
- where: apps/stress/src/scenarios/feed/scenario.ts:130 (depart)
- scenario: An item arrives and departs in the same frame before ever being read, or departs after being filtered before its first read. It still enters the displayed leaving rows. The spring samples `gone === true` on first sight and contributes no row position. Once the entrance offset reaches zero, its red bar is drawn at the top instead of remaining hidden or fading from a previously displayed row.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/feed/scenario.ts
- size: function
- cause: all departing items are drawn even when they have no displayed row
- confidence: sure

## Dense lists draw overlapping bars even after the springs settle
- where: apps/stress/src/scenarios/feed/view.ts:19 (draw)
- scenario: At 400 visible items and a 200 px canvas, settled rows are about 0.495 px apart while every bar is at least 1 px high. Later bars paint over earlier ones, obscuring the individual lengths and colors used to show list order. Bar height should fit the available row spacing.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/feed/view.ts
- size: line
- cause: minimum bar height exceeds scaled row spacing
- confidence: sure

## Files read
apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts
<!-- done: 6 findings, files read: 3 -->
