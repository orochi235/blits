## A bounded voice can move its entire role to a later place in the fold
- where: src/engine/fold/contribution.ts:91 (contribution)
- scenario: Cue bounded role member A, an unrelated voice B on the same replace channel, then role member C. Give A a signal that returns 0 for a subject and place that subject outside A's bound. The early return omits A from role registration, so C folds after B. Give A the same zero signal without the bound and the role folds before B, at A's place. The bound should leave the same output as reading the zero signal.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: outside-bound shortcut skips zero-weight role membership
- confidence: sure

## Retargeting through a remap changes the incoming speed
- where: src/engine/fold/contribution.ts:527 (clockSpeed)
- scenario: A subject moves at 1 unit per mix ms. Retarget it with keys using `from: 'current'`, rate 1, and a linear remap that plays the entire 200 ms source in 100 ms. The first-segment tangent is calculated as 1 unit per source ms, so the remap leaves the subject at 2 units per mix ms instead of preserving 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tangent conversion omits the voice's own source-time mapping
- confidence: sure

## A full-turn change is treated as motion on scalar angle channels
- where: src/engine/fold/contribution.ts:582 (slopeFor)
- scenario: When the last two scalar angle poses differ by exactly one turn, as with readings of 0 and 360 on an unwrapped degree channel, the short-way displacement is 0. The scalar branch stores an explicit zero slope, so a from-current segment bends out of a standstill instead of leaving along its authored curve. The array branch correctly omits this tangent.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stationary comparison precedes angle wrapping
- confidence: sure

## An extra delta field can crash a fade that waits for rest
- where: src/engine/fold/contribution.ts:609 (isRest)
- scenario: Give a patch `writes: ['x']` in an x-only kit and return `{ x: 0, diagnostic: 1 }` from its final sample. Ordinary folding drops the extra field. After `fade({ at: 'rest' })`, the rest check passes the missing diagnostic channel to `restsAt`, which dereferences its rest and throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rest detection inspects unregistered delta keys
- confidence: sure

## A bounded patch can wait forever in a fade to rest
- where: src/engine/fold/contribution.ts:91 (contribution)
- scenario: Probe a subject while it is inside the bound of a non-stepping patch, ask the voice to `fade({ at: 'rest' })`, then move the bound away and leave it there while the patch's samples reach rest. The bound shortcut returns before the rest check and never marks this record rested. The same signal reading 0 without a bound still samples the patch to detect rest.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: outside-bound shortcut bypasses rest tracking
- confidence: sure

## Pausing an owner can advance a frozen child's state past its end
- where: src/engine/fold/contribution.ts:273 (endFor)
- scenario: Use an owned stateful patch with a 100 ms duration, `freeze: 'after'`, and a step that accumulates dt. Let both clocks run at rate 1 from mix time 0 and pause the owner at mix time 200. On the next probe the child is still frozen, but `keptEnd` skips owned voices and the paused owner's inverse clock returns 200 for the child's end. The child accumulates time beyond the 100 ms endpoint.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: frozen endpoint inverted using the current owner clock
- confidence: sure

## Repeated probes advance an off-lane weight signal more than once in a frame
- where: src/engine/fold/contribution.ts:135 (contribution)
- scenario: Use an off-lane patch without a step and a weight signal that accumulates dt in `setting.keep`. Probe at time 0, sync to time 100, and probe the same subject twice. Both probes prime dt from the same prior sample and call the signal before checking the delta cache. The two probes add 100 ms each, although the signal is documented as read once per subject per frame.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts
- size: function
- cause: weight evaluation precedes the same-frame cache check
- confidence: sure

## A pose can silently lose its __proto__ channel
- where: src/engine/fold/blank.ts:24 (blanks)
- scenario: Build a kit with an own computed key, `kit({ ['__proto__']: sum() })`, and probe an empty mix. The key is present in the kit's channel list, but assigning its numeric rest to a fresh pose invokes the inherited prototype setter and creates no own property. The rest assignment in the fold also goes through that setter, leaving the pose without the channel.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: channel initialization uses prototype-sensitive assignment
- confidence: sure

## History pruning can discard motion segments needed after an owner reverses
- where: src/engine/fold/weigh.ts:100 (leastSince)
- scenario: In a mix with 100 ms of history, let an owned motion switch segments at mix and source time 50. The owner reads 100 at mix time 100, then reverses to source time 25 at mix time 145 and runs forward again. At mix time 200 the history horizon for the child is reported as source time 100, allowing the older segment to be pruned even though a projection to mix time 145 still needs it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: owned clocks use only the left endpoint of the history window
- confidence: sure

## Files read
src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 9 findings, files read: 3 -->
