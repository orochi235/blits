## Retargeting docs omit the deferred timestamp after the host sleeps
- where: src/types/motion.ts:175 (Spring.to), src/types/motion.ts:200 (Tween.to)
- scenario: A host probes a settled subject, reads mix.inert as true, then retargets without passing at after a long idle period. Both docs say the change starts at the latest frame, but the retarget takes effect on the next sync, just like push and set.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: duplicated default-time contract
- confidence: sure

## The speed-only settling contract omits the restriction on structured channels
- where: src/types/motion.ts:79 (MotionOptions.settleOn)
- scenario: A host opts into speed-only settling on an unbounded affine glide or a zero-stiffness quaternion spring. These satisfy the documented coast conditions, but cue throws when Motions.cuedOn sees a space and a speed-only coast.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cue-time restriction missing from option contract
- confidence: sure

## Tween.set promises to preserve a velocity it recomputes
- where: src/types/motion.ts:52 (Moving.set, inherited by Tween)
- scenario: A linear 1000 ms tween goes from 0 to 10. At 500 ms call set(subject, 8, 500) and read at 500 ms. The remaining two units form a new 1000 ms stretch at 2 units per second, whereas the inherited setter contract promises to preserve the incoming 10 units per second.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: spring and glide setter contract inherited by tween
- confidence: sure

## Setting.elapsed describes voice time even when a remap supplies patch time
- where: src/types/patch.ts:72 (Setting.elapsed)
- scenario: Remap a 1000 ms function patch to play over 2000 ms and read at 1000 ms of voice time through a linear map. The fold primes elapsed with the mapped source time, 500 ms, so patch code using the documented elapsed to time voice-relative events sees them at the wrong time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: remapped source clock omitted from elapsed contract
- confidence: sure

## The documented fixed-step rule omits per-voice overrides and reduced motion
- where: src/types/patch.ts:226 (Patch.step)
- scenario: Set mix stepMs to 10 and cue a voice with stepMs: 0. After a 25 ms gap the patch steps once with the frame gap instead of once per whole 10 ms interval. Conversely a voice can request fixed steps even when its mix does not. Under reduced motion stepOf also disables fixed stepping.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mix default described as the effective step interval
- confidence: sure

## The patch kit contract omits identity matching for unnamed channels
- where: src/types/patch.ts:203 (Patch.kit)
- scenario: Publish a patch and construct the receiving mix with a separate instance of the same custom channel implementation, both leaving kind undefined. Cue throws even though the kind and arithmetic match, because fitsKit requires the identical channel object when the expected kind is absent.
- evidence: read
- severity: low
- fix:
- size: line
- cause: custom channel identity rule missing from kit contract
- confidence: sure

## The watched subject list retains old subjects across frames with no reads
- where: src/types/watch.ts:69 (Watched.subjects)
- scenario: With a watcher active, probe an unnamed subject and sync three more frames without probing or pulling it. subjects() still includes the subject. The debugger rotates seen and was only in frameOf when a later observation is recorded, while sync only flushes the pending observation.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: watched subject sets age on observation instead of sync
- confidence: sure

## Registry notifications also report mixes explicitly closed by the host
- where: src/types/watch.ts:26 (RegistryChange)
- scenario: Keep a strong reference to a mix, subscribe to the registry, then call mix.close(). The registry emits gone immediately via unregister even though the mix has not been collected. A debugger relying on the documented collection-only meaning misclassifies the notification.
- evidence: read
- severity: low
- fix:
- size: line
- cause: explicit unregistration omitted from gone contract
- confidence: sure

## Hold.step can throw for a paused mix
- where: src/types/watch.ts:182 (Hold.step)
- scenario: Sync a mix, set its own rate to zero, then take a hold and call step(16). With the transport on its ordinary forward clock, hostAhead cannot find a host time at which the mix advances and step throws, though the signature's contract promises to play the requested mix-time increment.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stepping prerequisite omitted from hold contract
- confidence: sure

## Weight signals receive a zero setting.weight before their own weight is evaluated
- where: src/types/patch.ts:78 (Setting.weight)
- scenario: Cue a voice with a signal that reads setting.weight to apply a threshold to the current frame's weight. Both prime and primeLaned initialize the field to zero, and the fold assigns the evaluated weight after calling the signal. The field therefore does not have the documented post-fade, post-signal meaning during a signal call.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: patch-specific weight semantics documented on the shared signal setting
- confidence: sure

## Fixed-step timestamps advance per interval while setting.elapsed stays at the sample time
- where: src/types/patch.ts:72 (Setting.elapsed)
- scenario: Sample a 1× voice at 30 ms after missing two 10 ms steps. A step callback integrating against elapsed sees 30 for the callbacks timestamped 10, 20 and 30. The fold primes elapsed once per sample and rewrites timestamp and dt for each step, so the two clocks in the setting describe different instants.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sample-time elapsed omitted from fixed-step setting contract
- confidence: sure

## Changing a copied wave's channels leaves the patch's declared writes stale
- where: src/types/patch.ts:241 (Patch.wave)
- scenario: Spread a wave authored for x and replace its wave options with options for y, as the field's copy contract permits. Wave at takes y from the replacement options, but the copied patch retains writes: ['x'] from construction, so the mix drops y.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: copy contract omits metadata derived from wave channels
- confidence: sure

## A duration-zero patch can observe nonzero pass numbers after remapping
- where: src/types/patch.ts:194 (Patch.duration)
- scenario: Cue a duration-zero function patch with loop: true and remap: { window: [0, 100], length: 100 }. At 150 ms of voice time its phase is 0, but setting.pass is 1. The voice uses the remap length for passes and the patch duration for source phase, contrary to the promise that both stay zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: effective voice duration omitted from zero-duration contract
- confidence: sure

## Zero weight does not suppress events from at while fading to rest
- where: src/types/patch.ts:99 (Setting.send)
- scenario: Give a function patch a signal weight of zero and request a fade to rest while its delta is still away from rest. The fold calls at to check that delta despite the zero weight. If at calls send, the event reaches drain, even though the send documentation says there will be no event at weight zero.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fade-to-rest exception omitted from send contract
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 14 findings, files read: 3 -->
