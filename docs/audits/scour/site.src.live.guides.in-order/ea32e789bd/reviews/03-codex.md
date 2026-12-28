## Rapid keyboard activation can send a dot out of the clipped stage
- where: site/src/live/guides/scrubbing.ts:74 (dot click handler)
- scenario: Focus a dot and press Enter four times about 70 ms apart. About 195 ms after the fourth press, the four 600 ms hops sum to roughly −169 px before bobbing. This can send the focused button through the top of the stage, where stage overflow clips it. Repeated activation should keep the focused dot visible.
- evidence: read
- severity: low
- fix: site/src/live/guides/scrubbing.ts
- size: design
- cause: uncapped additive hops
- confidence: sure

## A queued in-order slider seek also freezes panel playback
- where: site/src/live/guides/in-order.ts:186 (demo frame sync)
- scenario: Play the mix at a positive hold rate in the debug panel, then focus the guide's range input and press an arrow key. The seek is queued until the panel frees its hold, but the slider sets held immediately. The frame callback then skips the mix syncs that drive the panel's hold clock, so panel playback stops until the slider loses focus. The panel should continue playing while the guide seek is deferred.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: deferred seek suppresses debugger sync
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
