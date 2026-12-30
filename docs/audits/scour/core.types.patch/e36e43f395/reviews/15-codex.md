## Cue accepts a patch whose state initializer cannot handle the mix's subjects
- where: src/types/patch.ts:347 (PatchFor)
- scenario: Make a patch for `{ name: string; label: string }` with a subject-independent `at: () => ({ x: 1 })` and `state(subject) { return subject.label.trim(); }`, keeping its inferred object type with `satisfies Patch<Labelled, Pose, string>`. Cue it on a mix of `{ name: string }`. The `at` property passes the strict subject check and the bivariant `state` method accepts the narrower subject type. On the first read of a plain subject, `src/engine/voice/records/held.ts` calls the initializer and `trim()` throws.
- evidence: read
- severity: medium
- size: design
- cause: subject variance is checked only on at
- confidence: sure

## Hand-written stateful patches can omit the initializer that their callbacks require
- where: src/types/patch.ts:284 (Patch.state)
- scenario: Follow the hand-written stepped patch pattern in `test/time-map.test.ts` with a `Patch<number, Pose, { n: number }>` whose `step` increments `state.n`. Omit the initializer while assembling the object. The annotation and cue both accept it, although the engine supplies undefined on the first step and the increment throws. The equivalent factory call requires the initializer via `PatchState`.
- evidence: read
- severity: medium
- size: design
- cause: optional state initializer despite required callback state
- confidence: sure

## A kit's vector-width exception also admits channels that reject an array's element type
- where: src/types/channel.ts:69 (Merges)
- scenario: Install a custom `Channel<string[]>` whose merge trims each entry in a kit for `{ labels?: (string | number)[] }`. Two voices can write to that channel, one writing `labels: [42]`. The kit and patches typecheck, but the fold passes a number to the merge and `trim()` throws. The exception meant for fixed-width vectors bypasses the element-type check for every array.
- evidence: read
- severity: medium
- size: design
- cause: array-wide exemption from merge parameter checking
- confidence: sure

## The channel contract says custom folds always need a copy callback
- where: src/types/channel.ts:47 (Channel.copy)
- scenario: Give a custom additive channel a plain-object rest such as `{ x: 0 }`, with scale and an in-place fold, and omit copy. The published type comment says cue will refuse it. `checkFold` accepts it and `owned` copies the rest with the built-in copier. The comment should describe the copy requirement for rests the mix cannot copy.
- evidence: read
- severity: low
- size: line
- cause: unconditional documentation for a conditional requirement
- confidence: sure

## Cue accepts a patch that requires host fields on a hostless mix
- where: src/types/patch.ts:349 (PatchFor)
- scenario: Build a function patch with host type `{ label: string }`, `at` returning `{ x: setting.host.label.length }`, and options containing only `writes: ['x']`. Cue it on a default mix with no host. The method in `Patch` compares its setting both ways, the strict `at` signature erases the setting with `any`, and the runtime host check sees no declared reads. The first sample throws instead of the incompatible host being caught at cue or by its type.
- evidence: read
- severity: medium
- size: design
- cause: erased host parameter at the cue boundary
- confidence: sure

## Patch duration documentation says ordinary loops keep the pass number at zero
- where: src/types/patch.ts:243 (Patch.duration)
- scenario: Cue a 100 ms function patch with `loop: 2` and no remap, then sample at 125 ms of voice time. The `Patch.duration` comment says the pass stays 0 without a remap. The callback receives `setting.pass === 1`, which agrees with the clock and `Setting.pass` contract.
- evidence: read
- severity: low
- size: line
- cause: stale description of pass numbering
- confidence: sure

## A custom channel without a rest can leave a required pose field missing
- where: src/types/channel.ts:80 (Kit)
- scenario: Declare `kit<{ label: string }>({ label: { merge: (_a, b) => b, lerp: (a, b, u) => u < 0.5 ? a : b } })` and probe before cueing a voice, or after the last voice writing label leaves. The kit accepts this unbranded replacement channel, so the pose is typed with a required string but omits label and `pose.label.trim()` throws. The required-field check catches a direct `last<string>()` and misses the equivalent custom channel.
- evidence: read
- severity: medium
- size: design
- cause: required rest check depends on the stock replacement brand
- confidence: sure

## A timing query with no reached subjects reports other subjects' play times
- where: src/types/timing.ts:10 (TimingOptions.subjects)
- scenario: Cue a 400 ms patch for named subjects 0 and 2 with stagger delays 0 and 300, then ask `m.timing(h, { subjects: [1] })`. No subject passes the filter, so `state` is `never` and `subjects` is empty, but the empty-match branch calls `take(voice.soonest, voice.latest)` and returns the 0–700 ms play stretch of subjects 0 and 2. The documented filter promises that the aggregate covers only the subjects requested.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: function
- cause: no-match query falls back to the aggregate for an unfiltered voice
- confidence: sure

## Files read

src/types/channel.ts
src/types/motion.ts
src/types/patch.ts
src/types/timing.ts

<!-- done: 8 findings, files read: 4 -->
