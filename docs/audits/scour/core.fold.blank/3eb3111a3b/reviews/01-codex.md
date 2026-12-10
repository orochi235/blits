## Probing into an array shared with a replacement channel can erase the patch's value
- where: src/engine/fold/blank.ts:81 (createExclusive)
- scenario: Use a general-path mix with kit fields `a: vec(2, sum())` followed by `b: last<number[]>()`. A subject's points are `[3, 4]`, its patch returns those points as `b`, and the caller passes `{ a: subject.points, b: subject.points }` as the output. The reuse guard ignores plain rest-less `b`, so resetting `a` zeroes the points before the patch reads them. The result for `b` is `[0, 0]` and the subject's input is overwritten, where the fold should detach the shared output array.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/fold/blank.ts
- size: function
- cause: alias check excludes plain replacement channels
- confidence: sure

## An empty standalone fold creates a field the mix omits
- where: src/engine/fold/stack.ts:28 (fold)
- scenario: With `kit<{ label?: string }>({ label: last<string>() })`, fold no deltas, or supply a label at weight 0. The fold creates an enumerable own `label` with value `undefined`, while probing the same kit with no admitted contributions omits the key. A caller applying the result with object spread overwrites a previously supplied label only on the standalone path.
- evidence: read
- severity: medium
- fix: src/engine/fold/stack.ts
- size: function
- cause: unconditional initialization of rest-less fields
- confidence: sure

## Standalone fold promises required replacements that can be missing
- where: src/engine/fold/stack.ts:17 (fold)
- scenario: `fold(kit<{ label: string }>({ label: last<string>() }), []).label.toUpperCase()` typechecks and throws because no delta supplies a label. The API should require callers to handle absence for a rest-less channel or require that field to be optional in the kit.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/channels.ts, src/engine/fold/stack.ts
- size: design
- cause: kit type does not track the absence of a rest
- confidence: sure

## Changing an unrelated input can advance a stateful owner twice in one frame
- where: src/engine/fold/weigh.ts:169 (ownerBase)
- scenario: An owner uses `input((subject, setting) => gain(subject, setting) * ++setting.keep(key, () => ({ count: 0 })).count / 10, [gain])` with `gain = level(1)` and a child that contributes a constant 10. Probe a subject, set a different level used by another mix, then probe the subject again without syncing. The same owner runs again and the contribution changes from 1 to 2 even though neither its input nor its frame changed. Its kept count should advance only once here.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts
- size: function
- cause: owner cache invalidation uses the global input counter without checking its dependencies
- confidence: sure

## A default rest copy can strip methods from a nested class instance before a custom fold
- where: src/engine/fold/blank.ts:42 (checkFold)
- scenario: Give a custom channel a plain object rest `{ position: new Point(0, 0) }` and an in-place fold that calls `into.position.moveBy(...)`. The validation accepts the plain outer object without a `copy`. The default copy hands the fold a structured clone of the nested `Point` with its prototype removed, so the first contribution throws. The channel should get a usable copy or be rejected at setup with the instruction to provide one.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts, src/engine/mix/debug/clone.ts
- size: function
- cause: copyability is checked only at the root of the rest
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts

<!-- done: 5 findings, files read: 3 -->
