## Vector means skip the channel's copier after interpolation

- where: src/engine/fold/mean.ts:108 (foldMean)
- scenario: Give `vec(2, mean())` a `copy` callback that clones the tuple and records its ownership in a host WeakSet. Fold one writer and the returned tuple is registered. Add a second writer and the returned tuple is the raw vector interpolation array, so the host can no longer recognize a pose-owned tuple through its copier.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the stock vector allocation shortcut ignores a custom copier
- confidence: sure

## Repeated partial step failures grow the batch log beyond the history window

- where: src/engine/fold/step-batches.ts:62 (beginBatches)
- scenario: With 10 ms fixed ticks, a 20 ms cap and short retained history, probe successfully at 0, then probe every 20 ms with a step callback that succeeds on timestamps ending in 10 and throws on the other tick. The host can catch each error and continue syncing. Each probe records its successful tick in the finally path, but throws before the contribution reaches the snapshot path. The oldest snapshot stays at 0 and each distinct frame adds a row indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: partial batches are recorded without advancing snapshot retention when the step throws
- confidence: sure

## A bounded copy of an array mean loses its declared pull width

- where: src/engine/fold/channels.ts:274 (widen)
- scenario: Create a pair channel with `mean<[number, number]>({ width: 2, lerp })`, then use `{ ...pair, bounds: [0, 1] as const }` in the kit. The copied channel still averages through its registered merge, but its stored width is keyed to the original object. Pulling this field into a two-column buffer classifies it as scalar and throws the missing-width error on the first written pair.
- evidence: read
- severity: medium
- fix: src/engine/fold/mean.ts
- size: design
- cause: declared width is registered only on the original channel object
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/step-batches.ts

<!-- done: 3 findings, files read: 3 -->
