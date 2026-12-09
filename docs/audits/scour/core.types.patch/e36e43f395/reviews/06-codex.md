## Motion reads claim that interpolated values and velocities retain the input's literal type
- where: src/types/motion.ts:43 (Moving.read)
- scenario: A tween with explicitly typed endpoints `tween<string, { x: number }, 0 | 100>('x', { from: 0, to: 100, ms: 1000, ease: 'linear' })` reports `Motion<0 | 100>`. At the midpoint it returns value 50, so a typechecked lookup in `{ 0: 'start', 100: 'end' }` using the returned value yields undefined. Velocity is also typed as an endpoint literal. Read results should retain the axis shape with widened numeric elements.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: design
- cause: one generic describes endpoint inputs and computed samples
- confidence: sure

## Unbounded glide options accept edge behavior that is silently discarded
- where: src/types/motion.ts:139 (GlideOptions.edge)
- scenario: A caller builds a glide with `{ from: 0, velocity: 500, edge: 'stop' }` but omits `bounds` while composing its options. It typechecks and runs a plain coast. The options should require bounds when specifying an edge policy or edge spring stiffness, so the caller can catch the missing bounds.
- evidence: read
- severity: low
- fix: src/values/motion/motion.ts
- size: design
- cause: bounded and unbounded options share independent optional fields
- confidence: sure

## Function patch velocity reads can call a stateful callback before its state exists
- where: src/types/patch.ts:232 (Patch.velocity)
- scenario: Cue a function patch with `state: () => ({ x: 0 })`, an `at` that returns `{ x: setting.state.x }`, and a velocity callback. Call the handle's documented `read(subject, 0)` before the first probe. The function read calls `at` with undefined state, despite the callback receiving `Setting<{ x: number }>`. A read needs valid state or should return undefined before invoking the callbacks.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicit time reads skip subject state initialization
- confidence: sure

## Object easings allow two curve definitions and silently discard one
- where: src/types/patch.ts:14 (Easing)
- scenario: Add `steps: 4` to a preset using `{ ...preset, steps: 4 }` where the preset carries `linear: [0, 1]`. This typechecks as an easing, but the parser sees the linear points first and never applies the steps. The curve-specific fields should be mutually exclusive so the mistaken override is caught at compile time.
- evidence: read
- severity: low
- fix:
- size: design
- cause: structural union allows overlapping object variants
- confidence: sure

## Registry history documentation misses the default applied at transport creation
- where: src/types/watch.ts:22 (Registry.history)
- scenario: Set `watched().history = { ms: 5000, tape: true }`, then create a transport without history and attach a mix to it. The mix has debugger-added history despite the documentation limiting the default to mixes on no transport. Conversely, a transport created before that assignment keeps its lack of history when the mix joins. Document when the default is captured on both creation paths.
- evidence: read
- severity: low
- fix:
- size: line
- cause: transport creation omitted from the fallback contract
- confidence: sure

## Watched frame timestamps can differ from the timestamps the host passes to sync
- where: src/types/watch.ts:134 (WatchedFrame.timestamp)
- scenario: Sync at host time 100, acquire a hold (whose rate starts at 0), sync at 116, then probe and sync again. The frame observed for that probe carries timestamp 100 even though the host synced it at 116. A debugger using the documented host timestamps to measure frame gaps receives a stationary clock. The field needs to distinguish the hold's adjusted sync time from the host's input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timestamp contract omits debugger clock adjustment
- confidence: sure

## Watched pull columns are typed as present even when the host omits them
- where: src/types/watch.ts:163 (Pulled.columns)
- scenario: A host pulls into `{ x: new Float64Array(1) }` on a kit with `x` and `y`. The frame has no `y` column, but a consumer with standard strict TypeScript options can assign `record.columns.y` to a `Float64Array` and then throw accessing its length. The value type should admit undefined for omitted columns regardless of the consumer's compiler settings.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts
- size: line
- cause: total string index signature for a sparse column map
- confidence: sure

## Patch writes admits numeric channel keys that cannot resolve to a mixer slot
- where: src/types/patch.ts:210 (Patch.writes)
- scenario: Use numbered outputs such as `type Pose = { 0: number }` and a function patch with `writes: [0]` returning `{ 0: 1 }`. This typechecks. The key passes the kit check because JavaScript object keys coerce to strings, but voice construction looks up the number 0 in a slot map keyed by the string '0' and throws when reading the missing channel's lerp. Cueing should resolve the same key on both paths.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: numeric object keys are not normalized for map lookup
- confidence: sure

## A patch can promise initialized state while omitting the initializer
- where: src/types/patch.ts:234 (Patch.state)
- scenario: Construct a typed function patch with `S = { x: number }` and an `at` that reads `setting.state.x`. Omitting `state` while building the patch or composing its options typechecks, and a normal probe invokes the callback with undefined state and throws. The declaration should require an initializer for patches that promise a defined state.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: state initializer is optional for every state type
- confidence: sure

## Editing a keyframe through a patch can make a documented shallow copy play different stops
- where: src/types/patch.ts:243 (Patch.keys)
- scenario: Make `p` from a stop at phase 1 with `delta: { x: 100 }`, then assign 200 through `p.keys![1]!.delta.x` and make the documented `{ ...p, ease: 'linear' }` copy. The original still ends at 100 because its tracks were built at construction, while the copy builds its tracks from the exposed stop and ends at 200. An edit through the returned patch should either be refused by the type or be reflected consistently in the stops and the tracks.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: design
- cause: readonly array exposes mutable keyframe records alongside cached tracks
- confidence: sure

## Watchers can share a mutable pose value when a channel holds an uncloneable object
- where: src/types/watch.ts:152 (Probed.pose)
- scenario: Watch a custom channel whose value is an object with a number and a function, such as `{ level: 1, activate: () => {} }`. The clone fails on the function, so the snapshot keeps the original channel object. If the caller changes its level before the next sync or the first watcher changes it, a later watcher can receive that edit in the supposed snapshot of the earlier probe. The snapshot contract should describe this fallback or the implementation should isolate the mutable value.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts
- size: function
- cause: clone failure reuses the original channel object
- confidence: sure

## A weight signal receives the patch's state despite its `void` state type
- where: src/types/patch.ts:295 (Signal)
- scenario: A reusable weight signal wired to a stateful patch checks `setting.state === undefined`. The signature gives it a `Setting<void>`, but the mix primes the setting with the patch's actual state object before calling the signal, so the check can be false. The signal's setting type should describe that state as unknown or the mix should leave it unset for the signal.
- evidence: read
- severity: low
- fix: src/engine/fold/weigh.ts
- size: design
- cause: signal and patch share a primed setting with different declared state types
- confidence: sure

## Watched pull snapshots include unwritten values from reused buffer tails
- where: src/types/watch.ts:162 (Pulled.columns)
- scenario: Pull three subjects into a reusable three-element scalar output, then pull one subject into the same buffer. The second watch record lists one subject but its column contains three values, two left from the earlier pull. A debugger relying on the documented snapshot of what that pull wrote can display stale values or compute the wrong range. Record only the written prefix or document explicitly that the arrays include untouched capacity.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: snapshot copies buffer capacity instead of the written extent
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 13 findings, files read: 3 -->
