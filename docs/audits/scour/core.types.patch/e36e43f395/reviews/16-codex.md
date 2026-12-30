## A patch can cue against a host with the right field name and the wrong field type
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Use the typed host-patch pattern from test/engine/mix/compose.test.ts with a patch that declares reads: ['pointer'] and calls setting.host.pointer.toFixed() on a numeric pointer. Cue it on mix<Part, Pose> with host: { pointer: '7' }. The mix's default host type is unknown, Patch's method parameters are bivariant, and PatchFor erases the setting from its stricter at signature. The cue's field-presence check accepts the string, and sampling throws. The cue signature should require a compatible host for the callback.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/types/voice.ts
- size: design
- cause: host erased from the contravariant callback check
- confidence: sure

## Channel.copy says every in-place fold requires a custom copy
- where: src/types/channel.ts:47 (Channel.copy)
- scenario: Implement an in-place fold for a two-number array with rest [0, 0] and a scale method, and omit copy. The public comment says cue refuses this channel. checkFold accepts it because the rest is copyable, and the mix supplies its own array copy. A custom copy is required only when the mix cannot copy the rest itself.
- evidence: read
- severity: low
- size: line
- cause: documented fold guard omits built-in copying
- confidence: sure

## Keyframe metadata lets a caller change the rows of a matrix stop
- where: src/types/patch.ts:72 (Keyframe.delta)
- scenario: Build the number[][] keys patch from the nested-array snapshot test in test/values/motion/keys.test.ts. Assign p.keys![0]!.delta.a![0]![0] = 9 and sample phase 0. The readonly delta permits the write because its array special case covers only flat numeric arrays. The built track reads the edited snapshot, so the start changes from [[1, 2], [3, 4]] to [[9, 2], [3, 4]] through metadata expressly documented as read-only.
- evidence: read
- severity: low
- size: design
- cause: readonly keyframe values cover only flat arrays
- confidence: sure

## A broad patch can still take a subject-specific state initializer
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Extend the Animal, Dog and cat setup in test/strict-types.test.ts with patch<Animal, Pose, { x: number }>(100, (_p, _a, s) => ({ x: s.state.x }), { writes: ['x'], state(d: Dog) { return { x: Number(d.bark.toFixed()) }; } }). PatchState and PatchOptions use method syntax, so the Dog initializer is accepted. PatchFor checks the at subject parameter but leaves state bivariant. An unrestricted cue on the Animal mix passes the type check, and probing cat throws while initializing state. The subject restriction needs to cover the callbacks the mix invokes for each subject.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: subject variance check covers only at
- confidence: sure

## Timing falls back to the voice's passes when no requested subject is reached
- where: src/types/timing.ts:10 (TimingOptions.subjects)
- scenario: In the timing test with target: s => s !== 0, ask m.timing(h, { subjects: [0] }). No requested subject reaches the voice, so state is never and subjects is empty. The implementation nevertheless calls take with the voice's global delay range and returns those passes in plays plus an elapsed derived from them. The option promises to answer plays and elapsed over the requested subjects alone.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: function
- cause: empty filtered set shares the unspecified-subject fallback
- confidence: sure

## Timing's fade extension promise also reads as applying to a subject fade
- where: src/types/timing.ts:79 (Timing.shows)
- scenario: Cue a 400 ms patch with two named subjects and fade one subject at 350 ms over 100 ms. Ask timing for that subject. The docs say a host fade starting within the passes counts through its end, which gives 450 ms. Timing only enables that extension using the voice-wide fade, and clips subject fades against the pass window, so the requested subject's shows.to is 400 ms. The declaration needs to distinguish the two fade rules if the clipping is intentional.
- evidence: read
- severity: low
- size: line
- cause: documented fade extension omits voice-wide scope
- confidence: sure

## Files read

src/types/channel.ts
src/types/motion.ts
src/types/patch.ts
src/types/timing.ts

<!-- done: 6 findings, files read: 4 -->
