## A rest-less fold merges the first contribution with an inherited output value
- where: src/engine/fold/fold.ts:195 (apply)
- scenario: Probe into a reusable pose made with `Object.create({ label: 'default' })` and typed as `{ label?: string }`. Give `label` a rest-less channel whose merge joins two labels. The first voice writing `'active'` should seed the result with `'active'`, as it does with the mix's default output. The fold reads the inherited label and merges it, producing `'defaultactive'`.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roles.ts
- size: line
- cause: prototype lookup used as accumulator presence
- confidence: sure

## A plain-object channel with a nested Map stays active at its untouched rest
- where: src/engine/fold/rest-equality.ts:37 (near)
- scenario: Give a custom channel a plain-object neutral value such as `{ overrides: new Map<string, number>() }` and probe or call `atRest` with no voices. The standard pose copier clones the nested Map, and rest comparison rejects the two Map instances even though both are empty. `atRest` returns false on every idle frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing comparison for copied collections
- confidence: sure

## Bounds are silently ignored for bigint typed arrays
- where: src/engine/fold/typed-bounds.ts:37 (clampIndexed)
- scenario: Follow the bounded replacement-channel pattern in `test/engine/fold/stack.test.ts` with `{ ...last<BigInt64Array>(), bounds: [0, 10] }` and a contribution of `new BigInt64Array([12n])`. The channel type accepts the bounds and the fold returns 12n. It should clamp to 10n or reject bounds for that channel type when the kit is defined.
- evidence: read
- severity: low
- fix: src/types/channel.ts
- size: design
- cause: bounds accepted for a storage type the clamp skips
- confidence: sure

## A scalar role loses its custom interpolation on lanes
- where: src/engine/fold/channels.ts:122 (laneNumericOf)
- scenario: Before creating a mix, set a `sum()` channel's lerp to `(a, b, u) => a + (b - a) * u * u`. Cue two constant keys patches in the same role, contributing 0 and 8 with weight 0.5 each. The general fold calls the custom lerp and gives 2. The channel qualifies for lanes, where both scalar role gathering paths use `lerpNumber` and give 4.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/engine/lanes/pull/gather.ts
- size: function
- cause: lane eligibility checks fold arithmetic while role gathering assumes linear interpolation
- confidence: sure

## A throwing channel callback leaves replacement-band history behind the live fold
- where: src/engine/fold/fold.ts:197 (apply)
- scenario: Enable history and cue a voice writing a replacement label followed by a custom numeric channel. Start with a positive weight below the off threshold and probe to record the band as off. Let the weight cross the on threshold on a frame when the numeric channel's scale callback throws once. The label's live band is already on, but the throw skips recording it. On the next frame, move the weight inside the band and probe successfully. The label is visible and its band stays unchanged, so the successful probe does not record it either. Advance another frame and seek back to the successful frame. The seek reconstructs the old off state and loses the label.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: band state is mutated before fallible callbacks and logged only on normal return
- confidence: sure

## An existing mix keeps adding after its channel merge is replaced
- where: src/engine/fold/fold.ts:168 (apply)
- scenario: Create a mix with a `sum()` channel and lanes disabled. Replace the channel's writable `merge` with `Math.max` and clear its kind before cueing. Cue two keys patches constructed without a kit, contributing 2 and 3. A fresh mix using that channel gives 3, as does the standalone fold. The existing mix still gives 5 because it selected stock addition at construction.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/engine/fold/channels.ts
- size: design
- cause: cached stock arithmetic survives a channel callback replacement
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts
<!-- done: 6 findings, files read: 4 -->
