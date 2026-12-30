## Probing into an inherited getter throws on a channel with a rest
- where: src/engine/fold/fold.ts:335 (foldWith)
- scenario: Use the getter-backed output pattern in test/engine/fold/stack.test.ts with `get aim(): number { return 3; }` and a `sum()` channel. `probe('a', new Output())` with lanes disabled and no voices assigns the rest through the getter and throws. The same output pattern works for rest-less channels, where the fold creates a writable own property.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: function
- cause: rest initialization bypasses inherited-property handling
- confidence: sure

## Clamping a frozen channel array loses metadata attached by its copy hook
- where: src/engine/fold/fold.ts:221 (bound)
- scenario: Combine the WeakMap-backed unit tags and frozen copy hooks exercised in test/engine/fold/take.test.ts. A channel's copy freezes the new array and preserves the source unit from the WeakMap. For a tagged contribution `[2, 3]` in em with bounds `[0, 2.5]`, the pose first gets a tagged frozen copy, but clamping makes a generic mutable copy with no entry in the WeakMap. The final channel copy receives that untagged temporary, so the published `[2, 2.5]` has lost its em unit.
- evidence: read
- severity: medium
- fix: src/engine/fold/typed-bounds.ts, src/types/channel.ts
- size: design
- cause: frozen-array clamp drops the original copy source
- confidence: sure

## A copied regular expression makes an idle channel report that it is active
- where: src/engine/fold/rest-equality.ts:73 (nativeNear)
- scenario: Give a custom channel a plain-object rest such as `{ pattern: /warning/i }`, with scale and merge callbacks that leave it unchanged. With no voices, the mix copies that rest, cloning the RegExp. `atRest(subject)` descends through the object's fields, then rejects the cloned RegExp at its default case even though its pattern and flags equal the rest's.
- evidence: read
- severity: medium
- size: function
- cause: rest comparison omits native types copied inside plain objects
- confidence: sure

## A failed copy can leave the lending stack open permanently
- where: src/engine/fold/take.ts:37 (closeLent)
- scenario: Probe into a sealed output object whose writable fields all have rests. A channel with a plain-object rest accepts its rest in `copy` but throws on one selected object returned by `merge`. The fold assigns that object to the sealed output before the deferred copy throws. Its cleanup tries to delete the non-configurable field, masks the copy error, and skips truncating the global lending arrays and restoring the ambient start. Repeating failures in such outputs can accumulate abandoned entries across probes.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: function
- cause: shared-state restoration follows fallible output cleanup
- confidence: sure

## A copy hook installed after mix creation is skipped when reusing a vector output
- where: src/engine/fold/fold.ts:326 (foldWith)
- scenario: Follow the channel customization after mix construction in test/engine/fold/stack.test.ts and install the WeakMap-backed vector `copy` and `fold` from test/engine/fold/channels.test.ts after making the mix. With lanes disabled, probe into a reused output containing an equal-length array. The fold still reuses the array according to its cached stock eligibility and calls the new fold on an array its copy hook never initialized. In the test's fold, that makes `prior` undefined and the first coordinate NaN despite a finite contribution. The pose factory also retains the pre-customization copy.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts, src/engine/mix/mixer.ts
- size: function
- cause: array reuse and rest copying cache mutable channel behavior
- confidence: sure

## A same-time rest read at zero weight leaves hysteresis switched on
- where: src/engine/fold/fold.ts:364 (foldWith)
- scenario: With lanes disabled, a `last<string>()` channel and band `{ on: 0.6, off: 0.4 }`, probe at a level weight of 0.7, then set the level to 0 and call `atRest` at the same mix time. The cached-delta dry read puts the newly computed zero in `this.w` and leaves the earlier 0.7 in `held.weight`. The fold reports rest but skips clearing the band. Raise the level to 0.5 and probe again. The tag reappears below its on threshold, although it was just read at rest. A regular probe at zero, or a dry read at a positive weight below the off threshold, clears the latch.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: dry fold tests the previous weight for the zero transition
- confidence: likely

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/take.ts
src/engine/fold/typed-bounds.ts

<!-- done: 6 findings, files read: 6 -->
