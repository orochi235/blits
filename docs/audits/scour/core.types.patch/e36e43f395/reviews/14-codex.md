## Cue accepts a patch whose typed host is incompatible with the mix
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Adapt the host-backed patch in test/differential.test.ts to read a string field with `st.host.label.toUpperCase()` and declare `reads: ['label']`. Cue it on a mix whose host has `label: 1`. The cue type accepts it and the presence check passes, then probing throws. The cue type should reject the incompatible host.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the strict at signature erases the setting type and Patch's methods are bivariant
- confidence: sure

## Channel.copy says cue refuses copyless folds that it accepts
- where: src/types/channel.ts:49 (Channel.copy)
- scenario: A custom channel with a plain record rest, scale and in-place fold can omit copy and still cue and fold normally. The comment says cue refuses every channel that has fold without copy, whereas checkFold in src/engine/fold/blank.ts only requires it when the rest cannot be copied by the engine.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documentation omits the built-in copy fallback for fold
- confidence: sure

## Kit accepts a narrow list merge for a wider list channel
- where: src/types/channel.ts:69 (Merges)
- scenario: A custom `Channel<[string, string]>` whose merge uppercases the second string can be installed in `kit<{ labels?: string[] }>`. Two patches can then contribute one-element label lists and the second contribution makes merge dereference an absent element. The deliberate exemption for fixed-width numeric vec channels also exempts custom string-list channels with incompatible argument types.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: every array skips the contravariant merge check
- confidence: sure

## A typed hand-written patch can omit the state its callback needs
- where: src/types/patch.ts:284 (Patch.state)
- scenario: Take a stateful position patch that reads `setting.state.x` and declare it as a hand-written `Patch<string, { x: number }, { x: number }>`, leaving out the initializer. The object and its cue typecheck, but probing calls at with undefined state and throws. The factory already rejects the missing initializer for the same state type.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the public interface leaves the initializer optional regardless of S
- confidence: sure

## Nested keyframe arrays remain writable through the read-only stops
- where: src/types/patch.ts:72 (Keyframe.delta)
- scenario: Use the nested points shape from test/engine/fold/stack.test.ts in a keys patch with a stop at `[[4, 6]]`. Assign `p.keys![0]!.delta.points![0]![0] = 9` through the exposed stop. It typechecks, and the original patch samples 4 from the built track while a spread copy builds from the exposed stops and samples 9.
- evidence: read
- severity: low
- fix:
- size: design
- cause: only flat numeric arrays get a readonly array type
- confidence: sure

## Timing reports passes for other subjects when the requested subjects reach none
- where: src/types/timing.ts:13 (TimingOptions.subjects)
- scenario: In the target-filtering case in test/timing.test.ts, ask for subject 0 alone when the voice targets only subjects other than 0. Timing reports never and an empty subject list, yet its plays covers the voice's default pass interval and elapsed comes from that interval. The documented subject filter says both fields answer for subject 0 alone, which has no passes.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: function
- cause: an empty set of reached subjects uses the unfiltered timing fallback
- confidence: sure

## A frictionless spring accepts speed settling and silently ignores it
- where: src/types/motion.ts:111 (MotionOptions.settleOn)
- scenario: Make a spring with `stiffness: 0, damping: 0, velocity: 0.5, settle: 1, settleOn: 'speed'`. Its speed is already below the threshold, so the documented speed-settled coast should stop at release. Instead springLaw accepts the option, takes the DRIFT branch, and the spring moves indefinitely at 0.5 units per second. This combination needs defined speed-settling behavior or an explicit refusal.
- evidence: read
- severity: low
- fix: src/values/motion/laws/laws.ts
- size: function
- cause: speed settling is validated by stiffness alone and discarded by the drift law
- confidence: sure

## Files read

src/types/channel.ts
src/types/motion.ts
src/types/patch.ts
src/types/timing.ts

<!-- done: 7 findings, files read: 4 -->
