## A kit silently loses non-enumerable own channels
- where: src/engine/fold/channels.ts:433 (namesOf)
- scenario: Build a typed kit class with a decorator that installs its public `x: Channel<number>` as a non-enumerable own field initialized to `sum()`. The own-property validation accepts it, then `Object.keys` drops it. A rest-only probe has no `x` even though the pose type requires it. An own channel should be included or rejected explicitly.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validation and enumeration use different property sets
- confidence: sure

## Bounds reject fractional values that fit a foreign-realm float array
- where: src/engine/fold/typed-bounds.ts:27 (fitting)
- scenario: A browser host uses a custom Float32Array channel whose fold returns an array allocated by a same-origin iframe, for example a copy of a cached axis vector. With bounds [0.25, 0.75] and an axis of 0.9, the local instanceof checks miss the foreign Float32Array, so the clamp floors 0.75 to 0 and throws. The array can store the correct clamp value of 0.75 exactly.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts, src/engine/fold/rest-equality.ts
- size: function
- cause: realm-specific typed array checks
- confidence: sure

## A copied Map nested in a custom rest prevents an idle mix from resting
- where: src/engine/fold/rest-equality.ts:27 (near)
- scenario: Use a custom channel with a plain-object rest of `{ levels: new Map([['main', 0]]) }` and call `atRest` before playing a voice. The default rest copy clones the nested Map. Its identity differs from the original and `near` returns false because Maps are neither indexed nor plain objects. The mix reports motion even though the pose consists entirely of copies of rest values.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: structural equality omits collections the rest copier clones
- confidence: sure

## Keys ignore a replacement lerp on a stock vector
- where: src/engine/fold/channels.ts:30 (lerpInto)
- scenario: Create `vec(2, sum())` and replace its public `lerp` with a midpoint step, the same callback customization used for a scalar channel in `test/engine/lanes/fill-edges.test.ts`. Play keys from [0, 0] to [8, 8] with no track override. At quarter phase the general fold still uses the registered stock linear in-place lerp and reads [2, 2]. It should use the channel's step and read [0, 0].
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in-place lerp registration survives replacement of the public callback
- confidence: sure

## A reentrant probe can replace an outer voice's vector contribution mid-fold
- where: src/engine/fold/fold.ts:137 (apply)
- scenario: On the general path play a keys voice writing a custom scalar followed by a stock vector, with distinct stagger delays for A and B so their vector phases are both interior and different. Let the scalar merge for A probe B once, guarded against recursion. The nested read writes B's interpolation into the same voice scratch array referenced by A's delta. The outer fold then reaches the vector slot and uses B's value for A. Channel callbacks are allowed to probe their mix.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/values/motion/patch.ts
- size: design
- cause: mutable interpolation scratch remains borrowed across a channel callback
- confidence: sure

## Reused vector outputs bypass the channel's custom rest copy
- where: src/engine/fold/fold.ts:305 (foldWith)
- scenario: Customize `vec(2, sum())` with a `copy` that returns a tuple with per-fold scratch state recorded in a WeakMap, and a custom `fold` that uses and updates that state. Probe into the same output twice. The stock reuse mark remains set, so on the second probe the tuple's numeric indices are reset but its scratch state is still that of the previous fold. The fold should start with the state established by the custom copy.
- evidence: read
- severity: low
- fix: src/engine/fold/channels.ts
- size: function
- cause: array reuse checks the registration but bypasses custom initialization
- confidence: sure

## Clamping materializes absent optional channels
- where: src/engine/fold/fold.ts:188 (clamp)
- scenario: Add bounds [0, 1] to `last<number>()` and probe a fresh pose with no active voice. The rest-less channel is omitted by the fold, then clamp assigns undefined to it and creates an own enumerable property. A host using Object.hasOwn or Object.keys sees a contribution where the documented last-channel pose omits the field.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional assignment of an absent bounded value
- confidence: sure

## Changing a vector axis channel's merge leaves the vector on stock lane arithmetic
- where: src/engine/fold/channels.ts:122 (stockFold)
- scenario: Create `const axis = sum(); const point = vec(2, axis);` and then set `axis.merge = Math.max` before building the mix. Play two otherwise lane-eligible keys voices contributing [2, 3] and [4, 1] at full weight. The general vector fold calls the axis's live merge and yields [4, 3]. The lane keeps using the vector's registered sum and yields [6, 4] because only the outer callbacks are checked.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/vec.ts
- size: function
- cause: stock arithmetic validation ignores callbacks delegated to an axis channel
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts

<!-- done: 8 findings, files read: 4 -->
