## A selector that throws after reading a follower can keep the mix awake after it lands
- where: src/engine/mix/signals/blend.ts:296 (blended)
- scenario: In a mix without history, blend frozen members using an input-backed selector that reads a slew and then throws once. Let the throw happen while the slew is moving. The finally block preserves the follower's kept state with its moving flag set, but the throw skips updating the blend cell's moving count. On retry the follower can land and subtract one from the previously zero count. The blend then blocks sleep on its negative count even after subsequent steady reads.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts
- size: function
- cause: follower state and movement count committed separately
- confidence: sure

## A handle sample can give the selector and its member two different copies of the same keep
- where: src/engine/mix/signals/blend.ts:368 (blendedAhead)
- scenario: Use the interrupted-frame setup from test/engine/mix/signals/blend.test.ts. Let the selector increment a kept counter and the first member's patch throw once before the second member samples. Have the second member's stateless function patch with velocity return the count from setting.keep for that same owner, initializing it to zero. Change the reported selector input and explicitly read the second member. The selector increments a scratch copy of its counter, but the patch's keep cannot see the increment and can initialize a second counter. A live retry installs the selector's counter on the member before sampling it. Both callbacks in the isolated read should use the same scratch counter.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/values/motion/easing/velocity.ts
- size: design
- cause: selector and patch use separate scratch keep maps
- confidence: sure

## An isolated follower sample can mark the live mix as moving
- where: src/engine/mix/signals/follow.ts:34 (note)
- scenario: Use an input-backed follower as a frozen voice's weight and let the mix come to rest after probing a settled subject. Give the follower a finite from and explicitly read the voice's function patch with velocity for a different subject that has never been probed. The handle sample creates a moving follower in scratch state, but note stamps movedAt on the live mix's current frame. Asking inert then treats the mix as moving even though the only real read was settled and the handle sample created no live subject state.
- evidence: read
- severity: low
- fix: src/engine/fold/weigh.ts
- size: function
- cause: isolated weight sample records live follower notes
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
