## Motion patches retain every channel name ever used
- where: src/values/motion/motion.ts:65 (MotionPatch constructor)
- scenario: A host builds and disposes mixes with motion channels named for successive records, such as `row_${id}` in a dynamically generated numeric kit. After the old mixes and patches are collected, the module still holds each distinct channel name and its one-element array. Memory grows with all names ever used instead of the live patches.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: function
- cause: unbounded module-level interning
- confidence: sure

## An interior keyframe can miss its declared value
- where: src/values/motion/patch.ts:288 (segment), src/values/motion/patch.ts:319 (readNumber)
- scenario: Give a numeric track stops `0 → 0`, `0.5 → 10`, and `1 → 20`, with `ease: { linear: [0, 0.5] }` on the middle stop. Sampling at phase 0.5 applies that CSS linear curve at 1 and returns 5. The same stop as the final point of a track returns its declared value, 10, because endpoint sampling bypasses easing. A keyframe at its declared phase should have its declared value regardless of whether another stop follows it.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: interior stop hits interpolate as segment endpoints
- confidence: sure

## A spring with an omitted start can start away from its own target
- where: src/values/motion/motion.ts:191 (SpringShape constructor), src/values/motion/motion.ts:163 (StockShape.from), src/values/motion/motion.ts:173 (StockShape.aim)
- scenario: Use a per-subject target initializer that picks a spawn position once per subject, such as a position from a seeded random stream. Omit `from` and `velocity`. The first stretch calls the same initializer separately for the start and target, then calls it again to detect the value kind. The spring can visibly move from one random position to another even though the documented default starts it at its own target at rest. The repo already tests a motion initializer that advances a counter per call in `test/values/motion/gpu-mirror.test.ts`.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts, src/values/motion/motions.ts
- size: function
- cause: default start and target evaluated independently
- confidence: sure

## Reflected glides can stop on a wall with substantial speed left
- where: src/values/motion/motion.ts:245 (GlideShape.aim)
- scenario: Use a perfectly reflecting glide within a one-pixel gap `[0, 1]` from `0.5` at `1000` pixels per second with the default 325 ms decay. The coast has 325 pixels of travel, which would put its eventual rest at 0.5 after 325 reflections. The walk used to compute the patch's goal stops at 256 reflections and returns the wall as the goal. The same cap during sampling abruptly stops the subject there while it still has over 200 pixels per second before the cap.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: hard bounce cap substitutes a wall for the reflected coast's rest
- confidence: sure

## A tween's reported easing can change without changing its motion
- where: src/values/motion/motion.ts:315 (TweenShape constructor), src/values/motion/motion.ts:321 (TweenShape.spec)
- scenario: An easing editor keeps a mutable preset `{ steps: 2 }`, passes it to a tween, and edits the preset to four steps. The tween retains its compiled two-step curve, but its public `motion.ease` now describes four steps. Code that displays or saves the motion spec reports a different curve from the one that plays.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: function
- cause: motion spec retains a mutable easing descriptor
- confidence: sure

## Object-valued keyframes share their contents with callers
- where: src/values/motion/patch.ts:498 (keys), src/values/motion/patch.ts:465 (sampleKeys)
- scenario: Key a typed object-valued channel, such as a label style held by `last<{ text: string }>()`. After building the patch from a stop containing `{ text: 'Ready' }`, edit the original style or edit the style returned by a standalone `at` sample. The next sample returns the edited text because all three records share the same object. The built stops should keep their authored values and standalone samples should not mutate subsequent samples.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: shallow array-only copying at keyframe boundaries
- confidence: sure

## Editing a published keyframe makes an unchanged patch copy play differently
- where: src/values/motion/patch.ts:511 (keys)
- scenario: Construct `keys` with a numeric final stop at 10 and set `p.keys![1]!.delta.x = 20`. The type of the published keyframe allows that assignment. Sampling `p` at phase 1 still gives 10. Sampling `{ ...p }` at phase 1 gives 20, though the copy has the same authored fields. The published stop data and the built track need to agree, either by making the snapshot immutable or by allowing edits on both paths.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/types/patch.ts
- size: design
- cause: mutable public stops coexist with a cached private snapshot
- confidence: sure

## Glide edge options can silently do nothing
- where: src/values/motion/motion.ts:390 (glide)
- scenario: A caller sets `edge: 'stop'` while conditionally spreading in the scroll bounds only when the viewport is measured. An unmeasured invocation typechecks and constructs a coast that never stops on an edge. The same applies to a supplied edge stiffness. Requiring bounds when specifying an edge or edge stiffness would catch the ineffective configuration at the call site.
- evidence: read
- severity: low
- fix: src/types/motion.ts
- size: design
- cause: bounded-only options are accepted by the unbounded variant
- confidence: sure

## Files read

src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 8 findings, files read: 2 -->
