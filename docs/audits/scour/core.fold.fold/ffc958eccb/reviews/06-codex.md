## A rest-less channel throws on a reusable output whose inherited getter returns undefined
- where: src/engine/fold/blank.ts:77 (clearAbsent)
- scenario: Pass a class instance with a getter-only `caption: string | undefined` that initially returns undefined as the output for a `last<string>()` caption channel. Probe into a fresh instance after a caption voice starts. The reset sees undefined and leaves the getter exposed, so the fold's assignment throws. It should shadow the getter and return the contributed caption, as it already does if the getter returns a default string.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: checks inherited value instead of inherited property presence
- confidence: sure

## Paused send counts are discarded before the history store can receive them
- where: src/engine/fold/step-sends.ts:117 (trimHeldFrames)
- scenario: With a history store attached, pause the mix and use handle seeks with reads to rebuild and advance a fixed-step patch across several numbered frames at that mix time. Once those frames pass the host-time retention window, read again so the send log is trimmed. The older send counts are spliced out, retaining only the last seed and at most one rebuild marker, before the archive path assembles its rows. Preparing an earlier numbered frame can restore the frame itself but cannot restore the send count that controls which already-sent steps are suppressed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-time compaction bypasses send paging
- confidence: likely

## A live fold exposes a patch's plain-object value by reference
- where: src/engine/fold/fold.ts:212 (apply)
- scenario: Cue a patch that returns a reusable style record with a nested array for a `last<Style>()` channel, with lanes disabled. Probe, then edit that nested array on the returned pose before the next frame. The edit changes the style record the patch supplies on subsequent frames because `first` leaves plain objects alone. The patch-library guide promises a copy and standalone `fold` supplies one. A later merge selecting a plain-object result exposes the same alias through `merged`.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: first-value copy skips plain objects
- confidence: sure

## The array merge shortcut writes into a frozen accumulator from a custom channel
- where: src/engine/fold/fold.ts:122 (merged)
- scenario: Use a channel of `readonly number[]` with `rest: [0, 0]`, `copy: v => Object.freeze([...v])`, and pure replacement arithmetic (`merge: (_a, b) => b`, `scale: v => v`, with a step lerp). Fold `[2, 3]` at full weight. The custom copy is fresh but frozen, so the replacement triggers an indexed assignment into it and throws in both standalone and live folds. The pure channel requires no writable accumulator and should return the replacement's values.
- evidence: read
- severity: low
- fix:
- size: function
- cause: assumes a fresh custom copy is writable
- confidence: sure

## Clamping a plain bigint array changes its element type to number
- where: src/engine/fold/typed-bounds.ts:64 (clampIndexed)
- scenario: Use a bounded `last<bigint[]>()` channel with bounds `[0, 10]` and contribute `[12n, 4n]`. The output is `[10, 4n]`, still declared as `bigint[]`. A caller adding the two values gets a TypeError. The clamped value should be `10n`, as for the equivalent BigInt64Array channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: plain arrays use numeric stores even for bigint elements
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 5 findings, files read: 6 -->
