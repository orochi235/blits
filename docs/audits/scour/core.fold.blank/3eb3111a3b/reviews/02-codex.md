## An empty standalone fold can return undefined for a required pose field
- where: src/engine/fold/stack.ts:17 (fold)
- scenario: Call `fold(kit<{ label: string }>({ label: last<string>() }), [])` and then `pose.label.toUpperCase()`. Both calls typecheck, but the second throws because no contribution supplied a label. The return type should account for an absent rest-less channel, or the kit type should require that field to be optional.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/channels.ts
- size: design
- cause: pose type does not track whether a channel has a rest
- confidence: sure

## Standalone fold accepts a five-component ink pose as a replacement contribution
- where: src/engine/fold/stack.ts:43 (fold)
- scenario: Fold an ordinary four-component color through an `ink()` kit to get a five-number pose, then pass that pose as a delta to a kit with `ink(last())`. Both use `number[]`, so the call typechecks. The standalone fold returns five components unchanged, while a mix with the replacement kit refuses the same contribution because replacement ink takes four components.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing replacement ink validation
- confidence: sure

## A standalone fold adds an own key for a replacement channel that never contributed
- where: src/engine/fold/stack.ts:28 (fold)
- scenario: With `kit<{ label?: string }>({ label: last<string>() })` and no deltas, `Object.keys(fold(channels, []))` includes `label`. The same kit in a mix with lanes disabled omits `label` on a fresh probe, as the replacement channel documents. Spreading the standalone result over an existing label clears it, while spreading the probe leaves it in place.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional initialization of rest-less keys
- confidence: sure

## Fold validation accepts a rest whose nested class loses its methods when copied
- where: src/engine/fold/blank.ts:42 (checkFold)
- scenario: Define a channel for `{ counter: Counter }`, where `Counter` is a class with an `add` method. Give it a plain-object rest containing a counter and an in-place fold that calls `into.counter.add(value.counter)`. Validation accepts the plain-object rest without a custom copy. The fold's default copy structured-clones the nested counter as a plain object, so the first contribution throws. Validation should require a custom copy for this rest if the default copy cannot preserve the value type.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: copyability check examines only the outer object
- confidence: sure

## Owner weight signals miss subject-scoped host values in a projection
- where: src/engine/fold/weigh.ts:178 (ownerBase)
- scenario: Record host input for a child patch that declares a host field such as `amount`. Use the same field in its owner's weight signal, then change it with `touch(subject)` and probe that subject again in the frame. When projecting that frame, the child's setting gets the recorded subject-specific host view, but the owner's signal gets the frame-wide host view. The projected child can therefore weigh differently from the recorded probe.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: owner setting skips the subject-specific host lookup
- confidence: sure

## An unrelated level change can advance an owner's state twice in one frame
- where: src/engine/fold/weigh.ts:169 (ownerBase)
- scenario: Use `input(read, [levelA])` as an owner's weight, with `read` advancing a counter kept on the subject through `setting.keep`. Probe twice without syncing, changing only an unrelated `levelB` between probes. The second probe runs the owner signal again and advances its counter even though its own input and mix frame are unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache invalidation uses the global input revision
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts

<!-- done: 6 findings, files read: 3 -->
