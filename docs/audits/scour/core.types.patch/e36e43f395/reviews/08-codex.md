## Glide accepts edge and spring-back options when it has no bounds
- where: src/types/motion.ts:121 (GlideOptions)
- scenario: Configure a scroll glide with `{ from: 0, velocity: 1000, edge: 'stop', stiffness: 300 }` and omit its bounds. The options type accepts the configuration, and glide validates both settings but builds a plain coast that uses neither. The bounds-only options should require bounds so the missing scroll range is caught where the glide is authored.
- evidence: read
- severity: low
- fix:
- size: design
- cause: bounded and unbounded glides share the same option shape
- confidence: sure

## Moving.set omits the rule that an out-of-bounds glide stays released from its bounds
- where: src/types/motion.ts:51 (Moving.set)
- scenario: Put a resting glide with bounds [0, 100] at 120 with `set`, for example to move a scroll view during a drag. Its velocity stays zero and the glide remains at 120 indefinitely, even though the bounds contract describes where a coast can come to rest. The setter contract should explain that setting past an edge disables the spring back until the next push, as the glide factory's documentation does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared setter documentation omits glide's out-of-bounds behavior
- confidence: sure

## A single easing object can specify two curves and silently lose one
- where: src/types/patch.ts:14 (Easing)
- scenario: A caller starts with an ease preset `{ steps: 4, jump: 'end' } as const` and builds an override with `{ ...preset, linear: [0, 1] }`. The resulting object is accepted as an easing. The curve builder selects `linear` and silently ignores the step count and jump position. The object forms should be mutually exclusive so composing presets cannot silently choose a different curve.
- evidence: read
- severity: low
- fix:
- size: design
- cause: structural union allows fields from multiple easing variants
- confidence: sure

## Patch velocity types admit vectors for scalar channels and scalars for vector channels
- where: src/types/patch.ts:284 (Velocities)
- scenario: In a typed pose with scalar `x` and two-axis `p`, make a function patch whose first write is `x` and accidentally swap the derivative outputs to `{ x: [1, -1], p: 1 }`. The callback type accepts both entries, and `handle.read(subject)` returns the vector as the velocity paired with the scalar position. The return type should enforce the channel's scalar or vector shape.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: every channel uses the same scalar-or-vector velocity union
- confidence: sure

## A watched frame's timestamp can differ from the host's sync timestamp
- where: src/types/watch.ts:133 (WatchedFrame.timestamp)
- scenario: Sync at host time 100, take a hold, set its rate to 0.5, then sync at host time 200 and probe. The hold forwards 150 to the underlying sync, and the watcher records 150 from `mix.timestamp` when it builds the frame. A debugger using the declared host timestamp to correlate the frame with host input at 200 would use the wrong time. The contract should identify the held clock's timestamp or the frame should record the original host timestamp.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the frame exposes the timestamp after hold scaling
- confidence: sure

## Watched pull columns are typed as present even when the host omitted them
- where: src/types/watch.ts:163 (Pulled.columns)
- scenario: A host with numeric `x` and `y` channels pulls only `x`, then a debugger reads `frame.pulled[0].columns.y.length`. The watcher only records the columns supplied to that pull, so this throws on a missing `y`. The declared dictionary permits this access in strict TypeScript projects that use the default indexed-access setting. It should represent that a requested key can be absent, as the host's own `Columns` type does.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts
- size: line
- cause: total dictionary type for a partial pull record
- confidence: sure

## Watched pull column copies include values the pull did not write
- where: src/types/watch.ts:162 (Pulled.columns)
- scenario: Reuse a two-row `x` buffer after the subject list shrinks to one row. The next pull writes the first row only, while the watcher slices the entire buffer and delivers the previous second row too. The contract should state that each recorded array is the whole supplied buffer and that only its prefix for the recorded subjects contains this pull's output.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the contract describes written values but the recorder snapshots buffer capacity
- confidence: sure

## A spring's value type can disagree with the channel it writes
- where: src/types/motion.ts:175 (Spring)
- scenario: After changing a pose's `position` channel from scalar to a two-axis vector, leave a cue using `spring<Subject, Pose>('position', { from: 0, to: 100 })`. The call still typechecks, yet cue rejects the scalar spring on that vector channel. The value shape should come from the selected channel, or the selected channel should be restricted to keys compatible with the patch's value type. Glide and tween have the same independent value parameter.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: design
- cause: motion value type is independent of the selected output key
- confidence: sure

## A patch can promise initialized state without declaring an initializer
- where: src/types/patch.ts:234 (Patch.state)
- scenario: Add a numeric counter object to a custom patch as its state type and a `step` callback that increments `state.count`, but omit the initializer. Both the patch interface and the factory options accept that combination, so cue succeeds and the first step dereferences undefined. A patch declaring a state type that excludes undefined should require an initializer, including through the factory.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: the state initializer is optional regardless of the callback state type
- confidence: sure

## A function patch's velocity read can receive undefined for initialized state
- where: src/types/patch.ts:232 (Patch.velocity)
- scenario: Cue a function patch with `state: () => ({ speed: 10 })` and `velocity: (_, __, setting) => ({ x: setting.state.speed })`. Ask its handle for `read(subject, 0)` before the subject's first probe. The interpreter accepts the explicit nonnegative time and runs the callback with `held?.state`, which is undefined because the subject has no record yet. The read should wait for initialized state or supply a temporary initialized state before invoking callbacks that are typed to receive it.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicitly timed velocity reads bypass the first-subject state setup
- confidence: sure

## Patch.pack's advertised data includes an undefined value the reader never unpacks
- where: src/types/patch.ts:274 (Patch.pack)
- scenario: A stored counter uses `pack: s => s.count === 0 ? undefined : s.count` and `unpack: n => ({ count: typeof n === 'number' ? n : 0 })`. Undefined is valid structured-cloneable data. Once a zero-count frame is paged out and read back, the unpacker is skipped because the pager treats undefined as absence of state. The patch receives undefined where its next callback expects a counter. The packing contract needs to reserve that sentinel or storage needs to distinguish it from absent state.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts, src/values/motion/patch.ts
- size: design
- cause: packed state and absence share the undefined sentinel
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 11 findings, files read: 3 -->
