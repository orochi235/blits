## Motion option signals are absent from their channel folds
- where: apps/playground/src/blits/flow.ts:96 (flowOf)
- scenario: Edit the Spring Retarget preset's `to` expression to `s => [0, -60 * level("amount")(s)]` and add an amount level → changing the level changes the spring target, but the level has no edge to the spring and disappears from the offset fold. The fold should show the input that sets the target.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: patch dependencies are collected only for function patches
- confidence: sure

## Wiring an outer signal can freeze a nested pointer radius
- where: apps/playground/src/blits/flowSignals.ts:235 (Builder.signal)
- scenario: Use `(s, set) => share(around(2 + level("size")()), 1, 2)(s, set)` as a weight, wire its share node to another voice in Both, then change size → the original keeps reading size, but the wired copy keeps the radius it read when compiled. The nested around node is correctly withheld from wiring, but the share node offers the same dynamic call as part of its copied code.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/flowSignals.ts
- size: function
- cause: dynamic pointer argument guard checks only the outer call
- confidence: sure

## A channel fold can show the default rest for a composition with a different rule
- where: apps/playground/src/blits/flow.ts:157 (foldOf)
- scenario: Set scale to the last rule, add a voice writing scale, and call `foldOf(flowOf(comp), 'scale')` as the fold helper's default signature allows → the fold shows the default multiply rest of 1, although last has no rest. The ordinary Flow panel avoids the error by explicitly supplying a kit.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts
- size: design
- cause: optional kit defaults to unrelated composition rules
- confidence: sure

## An unchecked blend selector can be wired as a weight
- where: apps/playground/src/blits/flow.ts:113 (flowOf)
- scenario: Set a blend's selector to the invalid expression `0.5` and leave one member with an unfinished function patch → cueGroups skips compiling the selector because a member already failed. Flow sees no blend-field error and exposes the selector's blue output port. Wiring it to a working voice replaces that voice's weight with `0.5` as code, which fails compilation because it produces no function. The diagram should withhold the port until the selector is known to compile.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts, apps/playground/src/blits/cueGroups.ts
- size: function
- cause: missing blend error treated as successful validation
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 4 findings, files read: 4 -->
