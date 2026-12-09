## Blank poses call custom copy methods with the wrong receiver
- where: src/engine/fold/blank.ts:30 (blanks)
- scenario: Define an in-place channel with an instance-valued rest and a copy method that uses a helper on its channel instance. Cue accepts the copier. Calling mix.pose() or probing without an out calls that method through the array of copiers, where the helper is missing, and throws. Standalone fold invokes the same copier on its channel and succeeds.
- evidence: read
- severity: medium
- size: function
- cause: cached method loses its channel receiver
- confidence: sure

## Standalone fold silently switches a channel with a rest and no scale
- where: src/engine/fold/stack.ts:38 (fold)
- scenario: Supply a custom numeric channel with rest 0, additive merge and lerp, but omit scale. The kit type accepts it. With a delta of 10 at weight 0.5, standalone fold contributes the full 10. Cue rejects the same channel because a rest requires scale. The standalone input should be checked against the same contract.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/voice/cue.ts
- size: design
- cause: missing scale falls through to replacement
- confidence: sure

## Standalone fold promises a required value for an unwritten last channel
- where: src/engine/fold/stack.ts:20 (fold)
- scenario: Build kit<{ label: string }>({ label: last<string>() }) and call fold(channels, []). The returned type allows pose.label.toUpperCase(), which throws because fold initialized label to undefined. The output type should require handling absence for a rest-less field.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: unconditional pose return type
- confidence: sure

## Two laned replacement colors overwrite each other through a shared output array
- where: src/engine/fold/blank.ts:50 (exclusiveArray), src/engine/fold/blank.ts:72 (createExclusive)
- scenario: Extend the aliased-output case in test/engine/lanes/pull/pose-edges.test.ts to two color(last()) channels. Cue red on one and blue on the other, let both run on lanes, and probe into an out whose fields hold the same four-element array. The mixer excludes both names from the alias checks because neither has a rest. The lane copier reuses the array twice, so both pose fields show blue. Each field should hold its own result.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/lanes/pull/copyout.ts
- size: function
- cause: alias checks omit rest-less array outputs
- confidence: sure

## A nested probe overwrites a sharing patch's previous-call timestamp
- where: src/engine/fold/fold.ts:407 (foldSharers)
- scenario: Take the same-frame touch sequence in test/engine/voice/records/everyone.test.ts. Keep the patch sharing but off lanes by giving it a custom channel with a rest. Probe A at 100 ms, and in its 120 ms callback save setting.dt and probe B for the first time before returning the saved value. The nested read opens the same record and leaves B's stepped timestamp at the voice origin. The outer read then saves that timestamp for A. Touch and re-probe A at 120 ms and its dt now comes from the voice origin instead of staying 20 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: a nested read reuses the open sharing record
- confidence: sure

## A nested read from a rest copier can switch the outer probe's lane path
- where: src/engine/fold/fold.ts:249 (folded)
- scenario: Use a stock keys voice on x and a second kit channel whose custom rest copier makes a guarded probe of an already warmed subject. When probing a fresh subject that must fold through the general path, the nested probe changes linkedLaned to true during pose creation. The outer fold can then copy a lane row that does not yet contain the fresh subject's voice. The outer read should preserve its own lane decision. The public probe call evaluates pose creation in the same order.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: line
- cause: lane decision read after a reentrant copy callback
- confidence: sure

## Stock scalar folds ignore overrides to the channel's scale or merge
- where: src/engine/fold/channels.ts:201 (scalarOp)
- scenario: Follow the scale override pattern in test/probes.test.ts with sum() instead of angle(), set scale to (v, w) => v * w * w, and cue a delta of 8 at weight 0.5 with lanes disabled. Standalone fold calls the override and gives 2. The mix selects the stock scalar operation for the same channel object and gives 4.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: function
- cause: stock arithmetic metadata survives method replacement
- confidence: sure

## Custom rest-less tuples are assigned one number in pull
- where: src/engine/fold/channels.ts:156 (axesOf)
- scenario: A pose declares position?: [number, number] and uses last<[number, number]>(). A voice contributes [3, 4] and probe returns the pair. Pull accepts a Float64Array of length two for the column, but axesOf reports one and the general writer throws. The column needs a declared two-axis width or a type that refuses the unsupported channel.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/types/mix.ts, src/engine/lanes/pull/layout.ts
- size: design
- cause: one-axis fallback for a channel whose rest carries no width
- confidence: sure

## Reusing an output array can overwrite a different channel's rest
- where: src/engine/fold/fold.ts:303 (foldWith)
- scenario: Use a two-axis sum vector and a two-axis mul vector. To initialize a reusable out, assign the mul channel's rest array to the sum field and give the mul field a separate array. In a general fold, the sum field passes both the field-alias check and the comparison against its own rest, and the reset writes zeros into the mul channel's rest. The mul field and subsequent poses then start from zeros instead of ones.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/lanes/pull/copyout.ts
- size: function
- cause: reuse protects only the current channel's rest
- confidence: sure

## A plain rest containing a class instance passes the copy check and loses its methods
- where: src/engine/fold/blank.ts:38 (checkFoldCopy)
- scenario: Define a custom channel with a plain rest { vector: new Vector(0, 0) } and an in-place fold that calls into.vector.addScaled(...). The rest passes the copy check without a custom copier. The default copy uses structuredClone, which turns the nested Vector into a plain object, so the first contribution throws. The copy check should catch this rest and ask for a copier.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: copyability check inspects only the outer container
- confidence: sure

## A copied class-valued rest never counts as rest
- where: src/engine/fold/fold.ts:35 (restsAt)
- scenario: Give a custom channel a Counter class instance at count 0 as its rest, with the documented custom copy method returning a new Counter with the same count. With no voices, probe returns the copied zero-count Counter, but atRest is false because near only recognizes class instances by identity. A subject with no contributions should be at rest.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/rest-equality.ts
- size: design
- cause: rest equality cannot recognize copies of supported class instances
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts

<!-- done: 11 findings, files read: 4 -->
