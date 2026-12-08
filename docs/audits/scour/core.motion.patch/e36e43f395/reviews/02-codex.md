## Motion patches retain every distinct channel key for the life of the module
- where: src/values/motion/motion.ts:80 (MotionPatch constructor)
- scenario: A data-driven app creates and disposes mixes and motion patches for dynamically named channels. Each new name leaves its key and a frozen array in the module-level map after all its mixes and patches are gone.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded strong interning of caller-provided channel keys
- confidence: sure

## A spring can move at startup when only a per-subject target was supplied
- where: src/values/motion/motion.ts:197 (SpringShape constructor)
- scenario: Create a spring with no `from` or velocity and a `to` callback that chooses a random destination. The first stretch asks the callback separately for its starting position and its target, so it can spring between two draws despite the documented default of starting at its target at rest.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: the default start and target independently resolve the same callback
- confidence: sure

## Reflecting glides can solve against different bounds than their rest point
- where: src/values/motion/motion.ts:256 (GlideShape.edges)
- scenario: A reflecting glide's bounds callback consumes a fresh measured width on each call. Starting at 0 with velocity 150 and ms 1000, the callback first returns [0, 100] and then [0, 200]. The stretch's rest point is 50, but its stored walls let it coast toward 150. The solver and its settle check should use one set of walls for the stretch.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts, src/values/motion/laws/changes.ts
- size: design
- cause: target calculation and edge storage resolve bounds independently
- confidence: sure

## Sparse keyframes pick up inherited values for channels named like Object methods
- where: src/values/motion/patch.ts:138 (build)
- scenario: Keyframe a numeric channel named `constructor` with stops `{ constructor: 0 }`, `{ y: 1 }`, and `{ constructor: 10 }` at phases 0, 0.5, and 1. The middle delta inherits `Object.prototype.constructor`, so the track inserts the Object function at phase 0.5 instead of interpolating to 5 there.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited properties are accepted as explicit stop values
- confidence: sure

## Reading an array-valued keyframe endpoint can mutate future playback
- where: src/values/motion/patch.ts:345 (read)
- scenario: Read a two-stop vector patch with `p.at(0, subject, setting)` and modify its returned vector. The read exposes the cached endpoint array, so later reads and interpolation start from the modified vector instead of the authored stop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direct endpoint reads return the shared track value
- confidence: sure

## Retargets through nonlinear interpolators can start at the wrong speed
- where: src/values/motion/patch.ts:367 (read)
- scenario: Retarget a channel already moving at 1 unit per second from 0 to 10 over 1000 ms, with linear easing and a custom lerp that uses `u * u` as its fraction. The lerp's starting speed is 0, but the bend subtracts 10 units per second as though the lerp moved linearly. The resulting track starts at -9 units per second instead of continuing forward at 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the bend equates endpoint displacement with the lerp's starting derivative
- confidence: sure

## A copied keys patch can pick up stop edits the original ignores
- where: src/values/motion/patch.ts:544 (keys)
- scenario: Build a numeric patch from a caller-owned stop list ending at x = 10, edit that stop to x = 20, then copy the patch with `{ ...p }`. The original still reads 10 from its built track, while the unchanged copy reads 20 from the exposed stop list when it first builds. The same published stop data thus produces two different readings.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the patch publishes the caller's mutable stops but plays a snapshot
- confidence: sure

## Keyed reads lose a channel named __proto__
- where: src/values/motion/patch.ts:493 (readKeys)
- scenario: Create a keys patch with a numeric stop delta `{ ['__proto__']: 10 }` and call its `at` method. The channel is included in `writes`, but assignment into the fresh result object invokes its inherited prototype setter, which ignores the number. The returned delta lacks the declared channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dynamic output keys are assigned through inherited setters
- confidence: sure

## A tween accepts an infinite stretch that cannot finish
- where: src/values/motion/motion.ts:320 (TweenShape.ms)
- scenario: Pass `ms: distance / speed` with a nonzero distance and a speed that has dropped to zero. The constructor accepts Infinity and a tween with linear easing stays at its start for every finite sample. An invalid duration should throw when resolved, as it does for a nonpositive duration.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duration validation omits finiteness
- confidence: sure

## Files read
src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 9 findings, files read: 2 -->
