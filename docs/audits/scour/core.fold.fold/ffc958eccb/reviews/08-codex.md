## Standalone fold breaks identity-sensitive merges on object contributions
- where: src/engine/fold/stack.ts:49 (fold)
- scenario: Define a rest-less channel for object tokens whose merge returns a special token when both contributions are the same object. Supply the same token object twice. The live fold passes that token through as the first accumulator and merge recognizes the repeated token. Standalone fold copies the first plain object before merge sees it, so it takes the different-token path despite promising the same arithmetic as a mix.
- evidence: read
- severity: medium
- fix: src/engine/fold/stack.ts
- size: line
- cause: inconsistent copying of rest-less accumulators
- confidence: sure

## Rest comparison loses reference relationships inside copied values
- where: src/engine/fold/rest-equality.ts:25 (near)
- scenario: A custom channel's rest has two fields referring to the same object, such as a selected item and the first item in a list. A voice replaces one field with an equal-looking but distinct item. The channel can observe that selection no longer refers to the item in the list, yet atRest reports true because near compares each field pair independently.
- evidence: read
- severity: low
- fix: src/engine/fold/rest-equality.ts
- size: function
- cause: visited pairs do not preserve alias relationships
- confidence: sure

## A bounded neutral pose can fail its channel's custom rest comparison
- where: src/engine/fold/fold.ts:77 (restingValue)
- scenario: Extend the foreign Float32Array channel used in test/rest.test.ts with an equals callback that verifies its inputs are instances of the channel's Foreign constructor before comparing the axes. The neutral probe uses the channel's copy and produces a Foreign array. atRest compares that pose to the local Float32Array made by first(rest), so the constructor check fails even though no voice is playing.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: line
- cause: bounded rest bypasses the channel copy
- confidence: sure

## A rest-less channel cannot fill a reused output whose inherited getter returns undefined
- where: src/engine/fold/blank.ts:75 (clearAbsent)
- scenario: Use the class-instance output supported by test/engine/fold/stack.test.ts, with a getter for the optional channel that returns undefined before it has a value. Probe into it with a voice contributing to that channel and lanes disabled. clearAbsent leaves the inherited getter exposed because it reads as undefined. The fold's assignment then throws on the getter without a setter. An inherited getter returning a defined value is already shadowed, so the same assignment succeeds in that case.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: line
- cause: value check misses inherited property presence
- confidence: sure

## Paused send trimming can strand archived life rows in an active log
- where: src/engine/fold/step-sends.ts:116 (trimHeldFrames)
- scenario: With stored history, let two lives of the same subject send in the same paused frame and let the earlier life page its send first. pageSent attaches the earlier life's data to the live log's lives map for that frame. If the active record subsequently sends at that mix time after the old frame leaves the paused window, trimHeldFrames can splice out the frame's count without removing its lives entry. Time-based paging can no longer visit that key, so repeating the sequence on a long-lived record can accumulate entries until it is released.
- evidence: read
- severity: low
- fix: src/engine/fold/step-sends.ts
- size: function
- cause: count trimming skips associated life metadata
- confidence: likely

## Clamping a plain bigint array changes its element type
- where: src/engine/fold/typed-bounds.ts:62 (clampIndexed)
- scenario: Use the bounded last channel exercised with BigInt64Array in test/engine/fold/stack.test.ts, but declare the pose field as bigint[] and contribute [12n] against bounds [-2.5, 10.5]. Both folds accept the channel and the out-of-range comparison succeeds, but the plain-array path stores the number 10.5. Consumers expecting bigint then throw on bigint arithmetic. The bigint typed-array path delivers 10n for the same range and input.
- evidence: read
- severity: low
- fix: src/engine/fold/typed-bounds.ts
- size: function
- cause: bigint handling depends solely on typed-array brand
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 6 findings, files read: 6 -->
