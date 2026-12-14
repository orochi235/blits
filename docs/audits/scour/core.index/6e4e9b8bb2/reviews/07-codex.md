## checkPatch reports deterministic steps as different when keep uses a per-state owner
- where: src/testing.ts:246 (checkPatch)
- scenario: A patch initializes each subject with a fresh state object and its step increments a counter from setting.keep(state, init). Both runs start with equal state and produce equal counters, but the second keep map uses the second state object as its key. The checker reports different step landings even though both runs behave the same.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: identity comparison of owner keys from independent runs
- confidence: sure

## checkPatch accepts an unpack that loses private state
- where: src/testing.ts:336 (checkPack)
- scenario: A class stores its count in a private field. The patch supplies a correct custom clone and a pack that returns the count, but unpack always returns a fresh instance with count zero. Both restored instances compare equal to the snapshot because there are no differing own properties. A nonzero count is lost after paging, and the checker reports no serialization problem even though pack exposes the difference.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: round-trip comparison ignores packed representation of restored state
- confidence: sure

## checkPatch overlooks mutable function objects shared by state copies
- where: src/testing/deep.ts:375 (sharedIn)
- scenario: A patch with a custom clone stores a callable counter in its state, with a mutable count property on the function. Its clone copies the containing object but retains the function. The checker passes the clone, yet advancing the cloned counter changes the original state used by the running mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reachability traversal excludes callable objects
- confidence: sure

## checkPatch accepts clones that turn resizable buffers into fixed buffers
- where: src/testing/deep.ts:245 (equal)
- scenario: A state uses a resizable ArrayBuffer to grow a sample log. Its custom clone copies the current bytes to an ordinary fixed-length ArrayBuffer. The checker sees equal bytes and independent storage, then accepts the clone, while a later resize of the cloned state throws.
- evidence: read
- severity: low
- fix:
- size: function
- cause: buffer snapshots and equality discard resize capability and capacity
- confidence: sure

## A named kind cue loses its custom marks when the factory adds a layer
- where: src/show.ts:213 (playKind)
- scenario: A kind returns a voice with a custom halfway mark and a second cue starts at { of: 'intro', mark: 'halfway' }. This works with a single voice. When the kind adds a second visual layer, the named intro becomes a synthetic boundary without the first voice's marks. The second cue stays pending even though the original layer still reaches halfway.
- evidence: read
- severity: medium
- fix: src/types/show.ts
- size: design
- cause: layered name resolves to a marker without layer-defined marks
- confidence: sure

## Explicit freeze removes a motion cue's playback limit even though the motion cannot freeze
- where: src/show.ts:208 (playKind)
- scenario: Play a kind cue with length 100 and freeze 'after' whose kind returns a longer tween. The engine ignores freeze for motions, but playKind drops the scheduled end solely because the cue names freeze. The tween continues to affect the mix past 100 ms. The same motion under an inherited owner freeze keeps the scheduled limit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: explicit freeze tested before excluding motions
- confidence: sure

## checkPatch passes kept values that make history copying throw
- where: src/testing.ts:251 (checkPatch)
- scenario: A patch's at callback initializes a helper with setting.keep and the helper object has a function-valued own property. The delta is deterministic and the patch has no explicit state. The checker returns an empty array, but the mix copies kept values independently of patch.clone when retaining history, and structuredClone rejects the helper when the record is copied.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone validation checks explicit patch state only
- confidence: sure

## A layered cue answers its in mark before its fade-in has completed
- where: src/show.ts:230 (playKind)
- scenario: A show cues two layers named intro with a 100 ms fade-in. A sibling starts at { of: 'intro', mark: 'in' }. The synthetic voice carrying intro has no fade-in, so its in mark is at the start and the sibling starts 100 ms early. With a single layer the same anchor waits for the fade-in.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synthetic cue boundary omits the cue's fade-in
- confidence: sure

## Files read

src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/testing/deep.ts
src/types.ts
src/warn.ts

<!-- done: 8 findings, files read: 9 -->
