## Hosted shader callbacks always receive zero for dt
- where: src/gpu/hosted.ts:100 (Hosted.values)
- scenario: Use the documented Setting.dt in a shader patch's JS callback. On the second sync 16 ms after the first, a subject sampled every frame should see 16 ms, or the configured cap. While a compiled kernel stands in for the patch's own kernel, the callback instead sees zero on every subject and frame. It also sees zero under reduced motion, where the documented setting is Infinity.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/side.ts
- size: design
- cause: hosted sampling has no subject timing records
- confidence: sure

## Hosted rows survive an empty subject registration
- where: src/gpu/hosted.ts:151 (Hosted.place)
- scenario: Fold a large registered list through a stand-in with a hosted shader, then call subjects([], fieldsOf) and keep the GPU mix open. Dispatch exits on the empty list before Hosted.place can replace its row arrays, and relisting and the no-output cleanup only clear the mirrors. The CPU arrays for the old list remain allocated even across later empty frames.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: line
- cause: hosted layout omitted from relist and no-output cleanup
- confidence: sure

## A failed fold can leave a detached mirror listening after GPU teardown
- where: src/gpu/mirrors.ts:86 (Mirrors.of)
- scenario: Cue the same bounded scalar glide twice on one mix and schedule a push for a registered subject. Have the bounds callback throw at release, after succeeding during setup. Creating the second mirror detaches and removes the first from by, but prepare still queues both mirrors. The first takes the motion watch back in Mirror.prepare, then throws while committing the push, before the second can reclaim the watch. Closing the side after catching the error leaves the first mirror's listener on the patch, retaining its registered subjects and rows.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/prepare.ts
- size: design
- cause: detached mirrors can reclaim a watch outside the tracked mirror set
- confidence: sure

## A motion that reaches none of the registered subjects can overflow the dispatch stack
- where: src/gpu/prepare.ts:107 (prepare)
- scenario: Register a viewport's subjects, then cue a fresh scalar spring whose target predicate excludes them all. Leave its actual targets unprobed. Numbering skips every row, so the motion never learns its axes and the mirror's stride is zero. Prepare sees a mismatch with the scalar runner and unpacks it. The recursive dispatch repacks the identical scalar runner because the axes are still unknown and reuses the zero-stride mirror, repeating until the stack overflows. The channel should fold to its rest for those subjects.
- evidence: read
- severity: high
- fix: src/gpu/mirror.ts, src/gpu/mirrors.ts
- size: function
- cause: an unknown stride is handled as a discovered incompatible stride
- confidence: sure

## Refused hosted sampling still executes keep initializers
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: Cue a shader patch while a stand-in is compiled, with a JS at that uses Setting.keep to create a per-subject object on its first CPU probe. Hosted sampling executes the initializer for each reached audible subject, discards those objects, and refuses the voice. The fallback CPU probe executes the initializer again. The unsupported hosted read should stop at keep, so initialization happens only when there is a CPU record to hold it.
- evidence: read
- severity: low
- fix: src/gpu/hosted.ts
- size: function
- cause: refusal returns a freshly initialized value and continues sampling
- confidence: sure

## A rejected stand-in can set an unread motion's initial position
- where: src/gpu/prepare.ts:89 (prepare)
- scenario: On a device near its per-subject buffer limit, keep a compiled spring kernel around and add a second spring of the same runner shape plus a new shader. Let both springs fit natively, but let the shader's extra hosted rows push the stand-in over the limit. Make the new spring start at the subject's current x using from: subject => subject.x. The rejected stand-in builds the spring's mirror and caches its first stretch before the size check. Change x before the first fallback CPU probe and the spring still starts at the x from the rejected frame. The first successful read should determine where it starts.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts, src/gpu/mirror.ts, src/gpu/numbering.ts
- size: design
- cause: motion initialization mutates the first-run cache before candidate acceptance
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 6 findings, files read: 4 -->
