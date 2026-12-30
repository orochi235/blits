## A spread copy of a vector mean loses its declared column width
- where: src/engine/fold/mean.ts:52 (mean)
- scenario: Create a two-component mean with `mean<[number, number]>({ width: 2, lerp })`, then use `{ ...channel, bounds: [0, 1] as const }` in a kit. The copied merge still identifies a mean and two-component probes work. Pulling the same channel throws that the channel needs a width, even though the original mean declared one.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts
- size: design
- cause: mean identity survives spread while width metadata does not
- confidence: sure

## A stock compatibility label survives a change to the channel's rest
- where: src/engine/fold/channels.ts:129 (currentKindRule)
- scenario: Take `max()` for a numeric meter and set its rest to `-100` so negative contributions in the meter's range can win. A patch declaring an ordinary `max()` still passes the kit compatibility check against this channel even though a full-weight contribution of -10 folds to 0 in the declared kit and -10 in the receiving kit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stock compatibility snapshot omits rest
- confidence: sure

## Repeated partially successful steps can grow the batch log past the history window
- where: src/engine/fold/step-batches.ts:60 (beginBatches)
- scenario: Probe a stateful subject every 20 ms with `stepMs: 10`, `maxDt: 20` and a finite history window. Its step succeeds on the first tick of each frame and throws on the second, and the host catches the error and keeps syncing. Each read records the completed tick in the step loop's finally block, but a step exception exits before the snapshot checkpoint. The oldest snapshot never advances, so expired batch rows accumulate for the lifetime of the subject.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: log retention depends on snapshots that step exceptions bypass
- confidence: sure

## A vector mean skips the channel copier for its interpolated result
- where: src/engine/fold/mean.ts:102 (foldMean)
- scenario: Give `vec(2, mean())` a `copy` hook that freezes its copy, then fold one and two contributing voices. A lone contribution goes through the copier and yields a frozen array. The second voice takes the stock vector shortcut and publishes an unfrozen interpolation array without calling the copier. The same hook thus provides different ownership guarantees as voices enter or leave.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the fresh-vector shortcut ignores a configured copy hook
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/step-batches.ts

<!-- done: 4 findings, files read: 3 -->
