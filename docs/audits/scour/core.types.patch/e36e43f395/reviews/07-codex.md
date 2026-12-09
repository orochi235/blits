## Unbounded glides accept edge and stiffness options that have no effect
- where: src/types/motion.ts:121 (GlideOptions)
- scenario: Configure a fling with `from: 20, velocity: -200, edge: 'stop'` while omitting `bounds`. The options type accepts it, but `glide` takes its unbounded COAST branch and passes through the intended edge. The same branch discards a supplied stiffness. The options should require bounds when either setting is supplied.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: design
- cause: bound-only options are exposed on the unbounded shape
- confidence: sure

## Registry history documentation omits the default applied to shared transports
- where: src/types/watch.ts:21 (Registry.history)
- scenario: Set `watched().history`, create a shared `transport()` without a history option, then attach mixes. The documented no-transport restriction suggests those mixes will have no debugger-provided history, but `transport()` takes the registry default itself and its mixes share it. Document when the default is applied to a transport as well as to a standalone mix.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: the history comment describes only mix construction
- confidence: sure

## An easing object can select multiple curves while only one is used
- where: src/types/patch.ts:14 (Easing)
- scenario: Pass `{ steps: 4, linear: [0, 1] }` as a tween's `ease`, for example when spreading a preset and adding a steps override. TypeScript accepts the object because both properties belong to union members. `curve` selects `linear` and silently ignores `steps`, so the tween ramps instead of moving in steps. The type should require one curve form.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: object union members do not exclude other easing forms
- confidence: sure

## The fixed-step contract omits whole intervals discarded by maxDt
- where: src/types/patch.ts:241 (Patch.step)
- scenario: Give a mix `stepMs: 10` and `maxDt: 25`, then sample a playing subject after a 100 ms frame gap. The types describe one call per whole interval and describe each fixed step's dt as 10 ms. The engine only calls step twice and drops the other eight intervals permanently. A patch author using step to count intervals needs the contract to state that maxDt bounds the number of fixed steps and that the oldest excess intervals are discarded.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: the step contract leaves out the fixed-step catch-up cap
- confidence: sure

## Watched probe poses can lose methods promised by their type
- where: src/types/watch.ts:152 (Probed.pose)
- scenario: Use a custom channel holding a class instance, as supported by `Channel.copy`. A host probe returns the instance, but the watcher's `Probed<I, O>.pose` types the recorded value as that same class even though the debug snapshot uses structuredClone, which strips a user-defined prototype. Calling the channel value's method in the watcher typechecks and throws. Preserve the channel value's type in the snapshot or expose the snapshot's actual representation.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts, src/engine/mix/debug/tap.ts
- size: design
- cause: debug snapshots are typed as live poses after a prototype-losing clone
- confidence: sure

## Watched frame timestamps report the debugger's clock while held
- where: src/types/watch.ts:134 (WatchedFrame.timestamp)
- scenario: Sync at host time 100, take a hold with its default rate of 0, then sync from the host at 116 and probe. The resulting watched frame can report 100, because the hold syncs the transport at its unchanged synthetic line and the tap copies `mix.timestamp`. The documented host sync timestamp is 116.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/hold.ts, src/engine/mix/debug/tap.ts
- size: function
- cause: the tap reads the transport timestamp after the hold substitutes its clock
- confidence: sure

## A patch velocity method loses its receiver during a read
- where: src/types/patch.ts:232 (Patch.velocity)
- scenario: Extend a typed function patch with a `velocity(phase, subject, setting) { return { x: 1000 / this.duration }; }` method for a unit ramp. With a `Patch` contextual type, reading `this.duration` typechecks, as it does in `at`. A handle read calls `at` on the patch but calls the extracted velocity function with an undefined receiver, so it throws. Invoke the velocity method on the patch or require a receiver-free callback in the contract.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: line
- cause: the velocity method is extracted and invoked unbound
- confidence: sure

## Motion reads promise the input's numeric literal types for computed values
- where: src/types/motion.ts:43 (Moving.read)
- scenario: Create a linear `tween<Part, Pose, 0 | 1>` between 0 and 1 over 100 ms. After the voice meets the subject, reading at voice time 50 gives value 0.5 and velocity 10, although both properties are typed as `0 | 1`. An endpoint lookup keyed by the declared union can therefore return undefined. Motion reads should widen numeric literal inputs to numbers while retaining the scalar or axis shape.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: design
- cause: the read result reuses the endpoint input type
- confidence: sure

## Watched pulls report unwritten buffer tails as copied columns
- where: src/types/watch.ts:163 (Pulled.columns)
- scenario: A host reuses a column allocated for 100 subjects and pulls 10 after its list shrinks. The watch record has 10 subjects, but the tap slices the full buffer, including 90 stale entries from the previous pull. A debugger summarizing the copied column then includes poses this pull never wrote. Copy the written range or document that these are full input buffer snapshots whose trailing data did not come from the recorded pull.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: the tap copies buffer capacity without regard to the written range
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 9 findings, files read: 3 -->
