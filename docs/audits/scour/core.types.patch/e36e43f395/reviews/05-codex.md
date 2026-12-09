## A spring can start in motion when `from` is omitted
- where: src/types/motion.ts:98 (SpringOptions.from)
- scenario: Create a spring with `{ to: 10, velocity: 100 }` and sample its first frame. The default position is 10, but its initial velocity is 100 and it moves away from 10. The documented default says it starts at rest. `SpringShape` defaults the position from `to` independently of `StockShape.velocity`.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: position default documented as a velocity default
- confidence: sure

## An unbounded glide accepts edge behavior and spring-back stiffness it cannot use
- where: src/types/motion.ts:139 (GlideOptions)
- scenario: Configure a scrolling glide from 80 with a release velocity of 500, intending it to stop at the viewport edge, and supply `edge: 'stop'` while omitting `bounds` when wiring up the viewport. The call typechecks, but the glide selects the coast law and discards the edge configuration. A supplied spring-back `stiffness` is likewise unused on this path. The option types should require bounds when configuring their edge behavior.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: design
- cause: bounded-only options on the unbounded variant
- confidence: sure

## A watched frame reports the debugger's synthetic timestamp as host time
- where: src/types/watch.ts:133 (WatchedFrame.timestamp)
- scenario: Sync a watched mix at host time 100, take a hold at its default rate of 0, then sync at 200 and probe a subject. The frame handed to the watcher reports `timestamp: 100` even though the host synced that frame at 200. The hold passes its stationary synthetic time into transport sync, and `readyFrame` reads that value back through `mix.timestamp`.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/engine/mix/debug/tap.ts
- size: function
- cause: watcher samples the held clock's timestamp
- confidence: sure

## A watched mix's default read throws before its first sync
- where: src/types/watch.ts:86 (Watched.read)
- scenario: Use the entry from a registry add notification to read a newly made mix's pose, with no explicit time. A direct probe can already return the resting pose, but `Watched.read` passes the mix's initial NaN clock into `project` and throws before any pose can be read. The documented default read needs an initial-frame rule.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: default projection requires a clock that has synced
- confidence: sure

## A watched pose can lose methods promised by its type
- where: src/types/watch.ts:153 (Probed.pose)
- scenario: Give the kit a custom channel whose values are class instances with a prototype method, and probe a subject that has one of those values. The host can call that method on the channel value. The watcher receives a pose typed as the same `O`, but `copyPose` uses a structured clone, which turns an ordinary class instance into a plain object. Calling the method on the watched pose throws.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts, src/engine/mix/debug/tap.ts
- size: design
- cause: structured clone result typed as the original pose
- confidence: sure

## A timed velocity read can call a stateful patch before its state exists
- where: src/types/patch.ts:232 (Patch.velocity)
- scenario: Cue a function patch that initializes `{ speed: 20 }` in `state` and returns `setting.state.speed` from its velocity callback. Call `handle.read(subject, 0)` before the host first probes that subject. The explicit time bypasses the default-frame check and `fnRead` supplies an undefined state to the callback, which throws. The callback is typed to receive initialized state, and a handle read before the voice meets its subject is documented to return undefined.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: timed callback read skips the state availability check
- confidence: sure

## A patch can promise initialized state without providing an initializer
- where: src/types/patch.ts:234 (Patch.state)
- scenario: Write a custom function patch typed `Patch<Part, Pose, { speed: number }>`, put `setting.state.speed` in its `at` calculation, and leave off `state` while assembling the patch. The patch type accepts it, cueing succeeds, and the first probe throws because `freshOf` creates undefined state. A patch declaring an object state should require a state initializer.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: optional initializer independent of the declared state type
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 7 findings, files read: 3 -->
