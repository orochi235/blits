## Motion channel selection accepts outputs narrower than the motion can produce
- where: src/types/motion.ts:22 (ChannelFor)
- scenario: A kit exposes a numeric channel typed as `0 | 1`, and the caller cues `tween<Subject, Pose, number>('level', { from: 0, to: 1, ms: 100, ease: 'linear' })`. The channel passes the type check and a halfway probe returns 0.5 as a `Pose.level`, even though callers may exhaustively handle just 0 and 1. The channel check should require the result of sampling the motion to fit the channel.
- evidence: read
- severity: medium
- fix: src/types/motion.ts
- size: design
- cause: channel compatibility checked in the wrong assignability direction
- confidence: sure

## Glide options accept controls that conflict with the selected bounds mode
- where: src/types/motion.ts:142 (GlideOptions)
- scenario: A caller switches a scroll interaction to free coasting by omitting `bounds` while leaving `edge: 'stop'`, or adds bounds to a speed-settled coast while leaving `settleOn: 'speed'`. Both calls typecheck and throw during construction. Bounded and unbounded options should each accept the controls that their mode supports.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: independent fields encode mutually exclusive glide modes
- confidence: sure

## Hand-written stateful patches can omit their required initializer
- where: src/types/patch.ts:260 (Patch.state)
- scenario: A caller declares a hand-written `Patch<Subject, Pose, { x: number }>` with `at` returning `{ x: setting.state.x }` and forgets to add `state`. The declaration and cue typecheck, but the first weighted probe throws because the engine supplies undefined. The public patch type should enforce the initializer requirement that the factory already checks.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: initializer is optional regardless of state type
- confidence: sure

## Patch duration documentation says ordinary loops always report pass zero
- where: src/types/patch.ts:221 (Patch.duration)
- scenario: A 100 ms function patch on a looping voice with no remap reads `setting.pass` at 150 ms of voice time. It receives 1. The duration documentation says the pass stays 0 unless there is a remap, so a caller following it could build a separate loop counter and duplicate behavior the engine already supplies. The docs should describe the clock's pass count independently of remapping.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: line
- cause: pass count incorrectly tied to remapping
- confidence: sure

## Probed poses can retain opaque values that the clone contract says are copied
- where: src/types/watch.ts:155 (Probed.pose)
- scenario: The watch test named "copies the rest of a pose that holds what cannot be copied" passes a probe output containing a function. The recorded pose retains the original function, while the declared contract promises a structured clone and `Cloned` removes the function field. A debugger relying on an isolated data snapshot can still reach or mutate the original function through the frame. Document the opaque-value fallback and align the type with the supported snapshot contract.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: loose probe copying is described as a structured clone
- confidence: sure

## Watched maps and sets promise original entry prototypes after cloning
- where: src/types/watch.ts:167 (Cloned)
- scenario: A debugger watches a pose with a custom channel holding a `Map<string, Point>`, where `Point` has coordinates and a prototype method `length()`. Calling `pose.points.get('start')?.length()` typechecks but throws when the entry is present because the copied map contains a plain object. Clone the key and entry types recursively, including elements in sets.
- evidence: read
- severity: medium
- fix: src/types/watch.ts
- size: design
- cause: collection branch preserves unprojected generic arguments
- confidence: sure

## Registry entries promise a boolean for a property absent on supported older mixes
- where: src/types/watch.ts:94 (Watched.held)
- scenario: A debugger reads an older mix through the shared registry and uses `entry.held === false` to identify free mixes. Older entries can omit the field, so the debugger sees undefined and skips the free mix even though the type promises a boolean. The property should be optional, as the neighboring compatibility field `knows` already is.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: backward-compatible omission is missing from the type
- confidence: sure

## Spring options allow speed-only settling while the spring pulls toward a target
- where: src/types/motion.ts:117 (SpringOptions)
- scenario: A caller adapts a speed-settled coast into a spring by removing `stiffness: 0` and keeping `settleOn: 'speed'`. The options still typecheck, but `spring` applies its default stiffness of 170 and throws. The speed-settled variant should require an explicit zero stiffness.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: speed-only settling is independent of spring stiffness in the type
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 8 findings, files read: 3 -->
