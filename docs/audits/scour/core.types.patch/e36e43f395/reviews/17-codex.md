## A numeric vector channel can be installed for a pose that contains string axes
- where: src/types/channel.ts:69 (Merges)
- scenario: Build `kit<{ p: (number | string)[] }>({ p: vec(2, sum()) })` and cue a function patch writing `p: ['left', 2]`. The array exemption lets the kit typecheck, and the vector passes the string to numeric sum, which can concatenate it in the ordinary fold or coerce it to NaN in a numeric lane. The kit should reject the channel while still accepting `vec(2, sum())` for `number[]`.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts
- size: design
- cause: the fixed-width vector exemption also removes element-type checking
- confidence: sure

## A replacement vector can leave a required pose field absent
- where: src/types/channel.ts:80 (Kit)
- scenario: Use `kit<{ p: [number, number] }>({ p: vec(2, last<number>()) })` and probe with no voice contributing. The vector wrapper returns a channel with no rest and loses the replacement marker, so `pose.p[0]` typechecks and throws. The required-field check should also cover a vector with no rest.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts
- size: design
- cause: vector construction erases whether its channel can omit the field
- confidence: sure

## Channel documentation says stock in-place folds require a copy callback at cue
- where: src/types/channel.ts:47 (Channel.copy)
- scenario: Cue a patch writing a channel made by `vec(2, sum())`. The vector has an in-place fold and no copy callback, yet cue accepts it because the rest is an array the mix can copy. An author following the unconditional requirement would add a copy callback for a channel the mix already copies.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the copy requirement omits the built-in rest-copy path
- confidence: sure

## A hand-written stateful patch can omit its state initializer
- where: src/types/patch.ts:284 (Patch.state)
- scenario: Declare a hand-written `Patch<Item, { x: number }, { offset: number }>` with an `at` that returns `{ x: setting.state.offset }` and leave out `state`. It satisfies `Patch` and can be cued, but on the first probe the mix passes undefined as state and `at` throws. The public patch type should impose the initializer requirement it documents.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/types/motion.ts
- size: design
- cause: the state conditional is enforced only in the factory options
- confidence: sure

## A patch can be cued on a host whose fields have incompatible types
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Make a patch using host type `{ label: string }` and `reads: ['label']`, and have its callback use `setting.host.label.toUpperCase()`. Cue it on a mix whose host type is `{ label: string | number }` and whose current label is 42. The method comparison is bivariant and the additional function signature erases the setting type. The host field presence check passes and the callback throws on probe.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the contravariant callback signature erases host type
- confidence: sure

## PatchFor checks the subject of at but leaves other engine callbacks bivariant
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Declare a hand-written `Patch<Animal, Pose, number>` whose `at` accepts every animal and whose `state(d: Dog)` reads `d.bark.toFixed()`. The narrower initializer is accepted as a method and the patch can be cued on all animals. Probing a cat calls that initializer and throws. The callable subject contract must include the initializer and the other subject-taking callbacks.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only at has a contravariant subject signature
- confidence: sure

## Changing a glide from bounded to unbounded can leave incompatible options in a typechecked call
- where: src/types/motion.ts:143 (GlideOptions)
- scenario: Build a scroll glide with conditional bounds, for example `{ from: 0, bounds: scrollable ? [0, 500] : undefined, edge: 'stop' }`. Both branches pass the public type, but the unbounded branch throws at construction. The same hole lets a bounded scroll glide opt into the unbounded coast's speed settling. The options type can express the bounded and unbounded choices directly.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: bounds, edge, stiffness and settling mode are independently optional
- confidence: sure

## A motion declared with literal endpoints cannot be retargeted from its current reading
- where: src/types/motion.ts:207 (Spring.to)
- scenario: Author a scalar spring with the endpoint type `0 | 100`, an ordinary pair of panel positions. Mid-flight `read(subject)` correctly gives a number, but `to(subject, reading.value)` is rejected even though the spring and its channel handle every numeric position and the operation needs no value conversion. The corresponding setter, push and tween retarget have the same mismatch between the types of authored endpoints and valid subsequent inputs.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: design
- cause: motion controls reuse literal endpoint types where they need the widened shape
- confidence: sure

## Patch writers can name symbol channels that no kit can install
- where: src/types/patch.ts:252 (Patch.writes)
- scenario: A caller using a unique symbol to distinguish two animation properties can pass that key to `patch` as a write and return the corresponding computed property. The patch type accepts it, but `Kit` makes that member impossible and kit enumeration rejects symbol names at runtime. `ChannelFor` also accepts that symbol as a motion destination. Write names should use the channel-name domain that a kit supports.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts, src/types/motion.ts
- size: design
- cause: write-name unions leave symbols in the raw keyof branch
- confidence: sure

## Timing can report passes for subjects excluded by the timing query
- where: src/types/timing.ts:10 (TimingOptions.subjects)
- scenario: Ask for timing with `subjects: []` after filtering a timeline to an empty selection, or with only subjects the voice does not target. The empty match set falls back to the voice's global earliest and latest delays, so `plays` still spans passes and `elapsed` can describe an excluded subject. The documented answer is for the selected subjects alone. Omitting the option on an unnamed voice is the case where a voice-wide fallback is appropriate.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: explicit empty matches and an absent subject filter share the same fallback
- confidence: sure

## Timing rate documentation omits the last-played rate for a completed voice
- where: src/types/timing.ts:65 (Timing.rate)
- scenario: Let a 100 ms child finish at owner rate 1, then change the owner's rate to 2 while a longer sibling keeps it alive. `timing(child)` deliberately reports rate 1 and pass 100. The public field description reads as the rate of the current chain, which would lead a timeline inspector to expect 2 and 50 in that scenario. The description should say which point in the clock's history is used.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the public contract omits the completed-voice case
- confidence: sure

## Files read
src/types/channel.ts
src/types/motion.ts
src/types/patch.ts
src/types/timing.ts
<!-- done: 11 findings, files read: 4 -->
