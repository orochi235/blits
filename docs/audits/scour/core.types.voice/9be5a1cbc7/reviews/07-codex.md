## The documented store query drops older frames at the same mix time
- where: src/types/history.ts:50 (HistoryStore.load)
- scenario: Pause a mix at 100 ms for several frames, resume, and let those frames page out. A store following the documented query returns the latest frame at 100 plus later records. After prepare(100), seek({ frame }) for an earlier frame at 100 still throws because coverFrame requires that exact seq.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts if the load API is extended to select by frame
- size: design
- cause: time-only minimum load contract for frame-indexed restores
- confidence: sure

## An ordinary cue handle typechecks as an owner
- where: src/types/voice.ts:461 (OwnerHandle)
- scenario: Pass the result of mix.cue({ patch }) as owner on a second cue. A Handle structurally satisfies OwnerHandle because its fade method accepts all of the narrower method's options. The second cue throws in ownerOf because the first handle has no owner behind it. The same structural overlap lets an actual owner widen to Handle and accept fade({ at: 'rest' }), which also throws.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/mixer.ts, src/engine/marks/arc-cue.ts
- size: design
- cause: owner and voice handles share a structurally compatible method
- confidence: sure

## A fade deadline typechecks without requesting a fade at rest
- where: src/types/voice.ts:497 (VoiceFade.deadline)
- scenario: A caller builds fade({ over: 1000, deadline: 200 }) expecting the fade to finish by 200 ms. This typechecks, but move only examines deadline for a rest fade, so the regular fade runs the full second. The options should require at: 'rest' when deadline is supplied.
- evidence: read
- severity: low
- fix:
- size: design
- cause: deadline is independent of the fade mode
- confidence: sure

## A child rate ramp uses its owner's time despite the mix-time contract
- where: src/types/voice.ts:564 (Handle.ramp)
- scenario: For a live child under an owner playing at rate 2, call child.ramp(2, 100). The handle anchors the ramp in owner time and passes 100 directly to retime. The child reaches rate 2 after 50 mix ms, although the contract says the ramp lasts 100 mix ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ramp duration documentation ignores the parent clock
- confidence: sure

## A descriptor cannot make a blend member eligible for paging
- where: src/types/voice.ts:98 (VoiceSpec.as)
- scenario: Keep a long-running mix with a store and supply as and history.revive on short blends so their patches can be released once their fades finish. All members get the descriptor, but pageable excludes every blend member, so ended voices keep accumulating in memory while history reaches them. The descriptor contract omits this restriction and the same restriction on owned voices.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: line
- cause: descriptor documentation omits structural paging exclusions
- confidence: sure

## A remapped function voice reports velocity while its pose is clamped at the edge
- where: src/types/voice.ts:162 (VoiceSpec.remap)
- scenario: Remap a 100 ms function patch with a constant nonzero velocity to window [0, 200]. At voice time 150 the patch is sampled at phase 1 and its pose is stationary, as it was at 140. Handle.read still scales the patch's nonzero edge velocity by the remap slope, and a replacement spring inherits that velocity from a stationary pose.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: velocity differentiates the remap before the source-phase clamp
- confidence: sure

## A handle parked by a seek can retarget the same patch on a new branch
- where: src/types/voice.ts:608 (Handle.to)
- scenario: Cue a spring and keep its handle, seek back to before that cue, and cue the same spring object on the new branch. Calling to on the old handle reaches the patch now played by the new cue. Writes to a parked handle should be ignored. The same guard is missing from push and set.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: line
- cause: motion writes bypass the parked-handle guard
- confidence: sure

## Landed can report true before a known staggered subject begins moving
- where: src/types/voice.ts:632 (Handle.landed)
- scenario: Cue a spring from 0 to 1 for a named subject with a 200 ms stagger, using lanes: false. Sync and probe the subject at 0. Its record is early, and it has no motion run yet. Landed skips the early record and finds no moving runs, returning true. The same subject starts moving when probed after its delay.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: the landed check skips known subjects waiting out stagger
- confidence: sure

## A scheduled whole-voice fade can be silently replaced
- where: src/types/voice.ts:581 (Handle.fade)
- scenario: On a running endless voice at mix time 100, call fade({ at: 500, over: 100 }), then call fade({ at: 1000, over: 100 }) before 500. The contract says a whole-voice fade leaves an existing fade in place, but the second call overwrites outAt while the state is still live. The original start at 500 passes with no fade.
- evidence: read
- severity: low
- fix: src/engine/voice/fade.ts
- size: line
- cause: the fade guard only checks ramps already in progress
- confidence: sure

## A current-frame motion read can initialize a subject before the first probe
- where: src/types/voice.ts:621 (Handle.read)
- scenario: Just after cueing a spring at the current time with no stagger, call handle.read(subject) before probing that subject. The contract requires the subject to have been met and started. The unframed path instead allocates a motion slot and returns the initial value and velocity at time 0, running the patch's subject initialization early.
- evidence: read
- severity: low
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: an initial-velocity fallback for handoffs also runs on public reads
- confidence: sure

## A nested span cannot set its budget priority independently of its priority as a child
- where: src/types/voice.ts:420 (SpanSpec.priority)
- scenario: A nested span should hold its own 300 ms budget strongly but yield as a weak child of its parent. With priority omitted, the fitting code uses strong for its budget and weak in the parent. Explicitly setting priority: 'strong' to hold the budget also makes the child strong in the parent, and setting it to 'weak' makes the inner budget weak. There is no way to explicitly select separate priorities when either needs a nondefault value.
- evidence: read
- severity: low
- fix: src/engine/time/spans.ts, src/types/arc.ts
- size: design
- cause: one inherited field controls two different fit decisions
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 11 findings, files read: 2 -->
