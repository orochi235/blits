## Speed-based settling omits a channel restriction
- where: src/types/motion.ts:86 (MotionOptions.settleOn)
- scenario: A caller follows the documented coast rule and cues an unbounded glide with settleOn: 'speed' on a quaternion channel → cue throws in Motions.cuedOn because the channel has a motion space. The option docs should state that the restriction applies even to an unbounded coast on such a channel.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing motion-space restriction
- confidence: sure

## Tween.set promises to preserve a velocity that it recalculates
- where: src/types/motion.ts:55 (Moving.set)
- scenario: A linear 1000 ms tween from 0 to 100 moves at 100 units per second. Setting its position to 75 at voice time 500 → it starts a new 1000 ms stretch to 100 at 25 units per second, although Tween inherits set's promise to keep the prior velocity. The tween's set contract should describe the new stretch and its new velocity.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: tween inherits a velocity-preserving contract
- confidence: sure

## A copied wave silently drops newly added channels
- where: src/types/patch.ts:242 (Patch.wave)
- scenario: A caller copies a wave that animates x and replaces wave.depth with a depth map for x and y, as the documented copy contract permits → wave's at computes both channels from the new plan, but the copy retains the original writes and the mix drops y. Changing which channels a wave writes should work under the copy contract or the docs should require updating writes too.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: copied options and declared writes can diverge
- confidence: sure

## The documented maxDt bound has a reduced-motion exception
- where: src/types/patch.ts:66 (Setting.dt)
- scenario: A patch author relies on maxDt: 16 to bound setting.dt before integrating or iterating → in reduced motion, capped returns Infinity before considering maxDt, so a loop bounded by dt can hang. The docs mention both behaviors but should state which takes precedence when both are enabled.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cap documented without precedence
- confidence: sure

## Debugger reads can reach behind now without recorded history
- where: src/types/watch.ts:81 (Watched.read)
- scenario: A debugger reads a stateless, clock-driven keyframe voice at time 50 after syncing to 100, with no history and no intervening changes → read delegates to project, which supports this case. The docs and reach's description tell the debugger that no such read is possible, so a caller using them to gate inspection hides available samples.
- evidence: read
- severity: low
- fix:
- size: line
- cause: projection fallback omitted from debugger contract
- confidence: sure

## One debugger subscriber can erase another subscriber's frame data
- where: src/types/watch.ts:130 (WatchedFrame.probed)
- scenario: The first watcher takes the newest probe with frame.probed.pop(), which the public mutable array permits → flush gives the same frame to the second watcher, which now receives a frame missing that probe. The callback should expose a read-only record or receive its own snapshot.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: mutable callback payload shared across subscribers
- confidence: sure

## Hold.step can throw while the mix's own clock is paused
- where: src/types/watch.ts:183 (Hold.step)
- scenario: The host sets mix.rate = 0, syncs, and opens a hold. The debugger calls hold.step(16), which promises a forward step in mix time → hostAhead cannot reach a future mix time and step throws. The debugger needs a documented precondition or a step that works with the paused mix.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: host-clock dependency omitted from step contract
- confidence: sure

## Remapping breaks the documented elapsed and pass relationship
- where: src/types/patch.ts:75 (Setting.elapsed)
- scenario: A forward voice plays a remap window of [-100, 100] → contribution puts the remapped source time in elapsed and the original voice pass in pass. At the start the callback sees elapsed = -100 and pass = 0. The declarations should describe remapped source time and say that pass belongs to the voice clock.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: source and voice clocks conflated
- confidence: sure

## A weight signal reads zero from the field documented as the final weight
- where: src/types/patch.ts:79 (Setting.weight)
- scenario: A host uses a Signal that returns setting.weight to preserve the apparent current weight for some subjects → prime initializes weight to zero, and the engine computes and installs the final weight after calling the signal. The field docs should disclose that it has yet to be computed in this callback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: field documented only for the patch stage
- confidence: sure

## A held debugger frame reports synthetic host time
- where: src/types/watch.ts:128 (WatchedFrame.timestamp)
- scenario: A debugger holds a mix at rate 0 after sync(100), and the host calls sync(200) before probing → the hold syncs the transport at its synthetic line of 100, and the watcher reports timestamp 100 rather than the documented host timestamp of 200. Consumers correlating held frames with host events need the actual timestamp or a contract that identifies this value as the synthetic clock.
- evidence: read
- severity: low
- fix:
- size: line
- cause: synthetic held clock described as raw host time
- confidence: sure

## Files read

src/types/motion.ts
src/types/patch.ts
src/types/watch.ts

<!-- done: 10 findings, files read: 3 -->
