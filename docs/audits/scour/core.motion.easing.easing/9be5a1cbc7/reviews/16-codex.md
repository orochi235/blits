## Callback easings report the same speed in both directions at a corner
- where: src/values/motion/easing/easing.ts:166 (slopeAt)
- scenario: Tween from 0 to 100 in 1000 ms with `ease: u => Math.max(0, 2 * u - 1)` and read at 500 ms. The centered difference reports 100 units/s in either direction. The outgoing slope is 200 units/s going forward and 0 going backward. An owner using the same function also reports a moving child clock when backing into the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: symmetric difference ignores playback direction
- confidence: sure

## A tween read at its finish reports zero velocity when it is starting to play backward
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: Play a 1000 ms linear tween from 0 to 100, seek its live handle to 1000 ms, and set its rate to -1. An explicit read at that edge returns 100 with zero velocity. The next backward step enters the moving part of the tween, whose velocity in voice time is 100 units/s.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: end-of-stretch slope is suppressed in both directions
- confidence: sure

## A remapped function patch reports zero velocity when backing into its last pass
- where: src/values/motion/easing/velocity.ts:134 (fnRead)
- scenario: Cue the 1000 ms function ramp with a straight `remap: {}` and `freeze: 'after'`, seek to 1000 ms, and set the handle's rate to -1. A read at 1000 ms has the final value but zero velocity because `raw >= voice.span`; the source clock is about to move through the pass at unit speed and the patch has a nonzero derivative there.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: terminal freeze check ignores playback direction at the boundary
- confidence: sure

## A backward loop seam combines the previous pass's remap slope with the next pass's patch velocity
- where: src/values/motion/easing/velocity.ts:139 (fnRead)
- scenario: Loop a 1000 ms patch with `at: u => ({ x: 100 * u * u })`, `velocity: u => ({ x: 200 * u })`, and `remap: {}`. With rate -1, read at 1000 ms. The remap derivative correctly uses progress 1 of the preceding pass, but the velocity callback receives phase 0 of the following pass and returns zero. The backward outgoing side has a derivative of 200 units/s in voice time. The same mismatch occurs for velocities that use `setting.elapsed`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the remap derivative switches to the outgoing pass
- confidence: sure

## An unreached tagged voice can make channel inference throw
- where: src/values/motion/easing/velocity.ts:265 (channelUnder)
- scenario: Probe a subject with a moving tagged tween on `x`, then cue a tween on `y` with the same tag for that subject and a future start. `mix.velocity(subject, { tag })` throws for two channels because inference counts the pending tween. The explicit `x` query returns its velocity and the explicit `y` query returns undefined. Until the second tween reaches the subject, only one channel lends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel inference checks patch declarations without subject readiness
- confidence: sure

## A velocity read gives callbacks the live patch state
- where: src/values/motion/easing/velocity.ts:147 (fnRead)
- scenario: Give a patch plain per-subject state with a scratch array it fills and returns from `at`. After probing at 100 ms, explicitly read the handle at 300 ms. The other-time sample writes its pose into the live state's scratch array. Copying the returned value before calling `velocity` protects the read result, but the state and any live delta sharing that array have already changed. A read at another time should use a copy of the subject state, including when the patch supplies its own `clone`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: read settings alias the held subject state
- confidence: sure

## A timeline read before a remapped clip starts wraps into a fictitious preceding pass
- where: src/values/motion/easing/remap.ts:155 (sourceAt)
- scenario: Use the documented timeline helper with a one-shot clip starting at timeline time 500 ms and a playhead at 400 ms. With window `[0, 1000]`, `sourceAt(remap, -100, 1000)` returns 900 ms through the clip. A matching one-shot voice has no sample before its start. The helper needs to represent that absence or explicitly require the caller to exclude pre-start times. Negative passes apply to beginless backward loops, which this API cannot distinguish from an ordinary loop.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the helper applies beginless phase rules without a beginless clock
- confidence: sure

## Files read

src/values/motion/easing/easing.ts  
src/values/motion/easing/monotone.ts  
src/values/motion/easing/remap.ts  
src/values/motion/easing/tweened.ts  
src/values/motion/easing/velocity.ts

<!-- done: 7 findings, files read: 5 -->
