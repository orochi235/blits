## A bound cue accepts a target predicate in its type and then always rejects it
- where: src/engine/voice/bind.ts:10 (Binding.cue)
- scenario: Call `bind(m, subject).cue({ patch, target: () => true })`. The signature accepts the predicate, but the wrapper adds `subjects` and the mix rejects the combination. The bound cue's public type should match the supported inputs.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: only subjects omitted from the bound spec type
- confidence: sure

## The due heap retains replaced voices until their original fade would have ended
- where: src/engine/voice/due.ts:172 (DueQueue.prune)
- scenario: On a synced mix, fade a tagged single-subject voice over a long duration, then cue a spring on that subject with `replaces` naming the tag. Replacement retires the fading voice directly without invalidating its scheduled fade-end entry. Repeating the handoff retains every replaced voice until its original fade deadline, and heap pruning keeps those entries as though the voices still needed a visit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pruning checks the token but ignores the done state
- confidence: sure

## Motion writes through a parked handle mutate the patch before its cue
- where: src/engine/voice/handle.ts:269 (VoiceHandle.to, push, set)
- scenario: Cue a spring under history, seek to before its cue, then call `h.set(subject, value, 0)`. The seek leaves the handle's voice pending and parked, but the method dispatches to the patch, whose motion owner was cleared when the voice was parked. The write can change the spring's state outside the tape and be seen when the cue returns. Other handle writes ignore the handle until the cue is reached again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: motion mutators bypass the parked-voice guard
- confidence: sure

## Reusing a handle options object changes history replay
- where: src/engine/voice/handle.ts:228 (VoiceHandle.fade, rise, seek)
- scenario: With a tape, call `h.fade(opts)` with `opts.over = 1000`, then reuse the object for another call after setting `opts.over = 0`. On replay the first call cuts the original voice immediately. The original call read 1000 ms, which replay should preserve. The same reference capture applies to rise duration and seek's state mode.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay closures retain mutable options objects
- confidence: sure

## An explicit infinite start can become the next sync's time
- where: src/engine/voice/cue.ts:91 (cue)
- scenario: On an ordinary mix with no pace, cue a voice with `start: Infinity` and then sync. Instead of rejecting the nonfinite timestamp or leaving the voice pending, the cue sets the wake flag and the sync starts the voice. That wake flag should only apply to an omitted start when the mix is asleep.
- evidence: read
- severity: low
- fix:
- size: line
- cause: explicit start and asleep default share the infinity sentinel
- confidence: sure

## A replacement can remove the previous voice before its own scheduled start
- where: src/engine/voice/cue.ts:59 (cue)
- scenario: Before the first sync, cue a tagged voice on a subject, then cue a spring with that subject, `replaces` set to its tag, and `start: 500`. The check compares 500 with the mix's NaN clock and accepts the delayed replacement. The old voice is retired at the cue, while the new voice remains pending on a first sync at time 0. A future start also passes on an already synced mix paused at rate 0, because the check exempts a start mapped to Infinity. Both cues should be refused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: start comparison conflates unknown or unreachable starts with immediate starts
- confidence: sure

## A patch can pass kit validation on an inherited property and then crash constructing the voice
- where: src/engine/voice/cue.ts:129 (fitsKit)
- scenario: Cue a custom patch declaring a write to `constructor` against an ordinary kit containing only `x`. The inherited property makes the channel existence check pass, but the mix's slot map has no such channel. Voice construction then dereferences the missing slot's channel. The library should report that the kit lacks the declared channel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: prototype-chain membership used for a channel lookup
- confidence: sure

## An unsuccessful cue can reconfigure a spring already playing in another mix
- where: src/engine/voice/cue.ts:227 (playable)
- scenario: Play a scalar spring on a channel made with `sum()`, then try cueing the same patch in another mix whose channel uses `sum({ turn: 360 })`, giving the new cue both `target` and `subjects`. The second cue throws, but the earlier validation already installed angular wrapping on the shared spring. A subsequent retarget on the first mix can take the short angular path instead of the ordinary scalar path.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: patch configuration is mutated before cue validation completes
- confidence: sure

## An owned cue enters live at the exact start of a backward-running owner clock
- where: src/engine/voice/cue.ts:66 (cue)
- scenario: At a synced frame, use an owner running backward whose clock reads 100, then cue a child at `start: 100` on that owner. The new voice is constructed live and can be probed that frame. The engine's pending-start predicate refuses equality on a backward-running owner, so a child already pending at the same boundary would never start on that pass.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: equality at cue bypasses the direction-aware start predicate
- confidence: sure

## A stagger callback can drop a binding and leave its in-flight cue playing
- where: src/engine/voice/bind.ts:30 (bind)
- scenario: Cue a looping voice through a binding and have its stagger callback call the binding's `drop()`. The callback runs during voice construction, before the new handle appears in `mix.voices()` or the binding's set. The cue then enters the mix and a second drop returns immediately, leaving the voice playing on a dropped binding.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no dropped-state check after a reentrant cue
- confidence: sure

## A done motion handle can still read a value at an explicit time
- where: src/engine/voice/handle.ts:288 (VoiceHandle.read)
- scenario: Probe a spring on a subject, cut the voice, and call `h.read(subject, 0)` while the motion patch still has its subject record. The method forwards the explicit time through `readOf` to the patch and can return the old sample even though the handle is done. The handle API says the reading is undefined once the voice is gone.
- evidence: read
- severity: low
- fix:
- size: line
- cause: handle reads only guard the paged-out case
- confidence: sure

## Files read

src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 11 findings, files read: 4 -->
