## A patch can cancel a booker while its mix is being read
- where: src/engine/mix/hosts.ts:74 (book)
- scenario: Book an upcoming hit with a take that returns a cancellation callback. In a function patch on the same mix, call the returned booker's cancel method. The call retracts the outstanding booking, stops future booking, and removes the booker from the mix while the patch is running. The mix's read rule requires the call to throw before changing the booker or running any cancellation callbacks.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: booker host supplies no write guard for cancellation
- confidence: sure

## A fixed-step handle seek can report exact after rebuilding with a different weight
- where: src/engine/mix/hosts.ts:227 (seekDoubt)
- scenario: Cue a patch with stepMs 10 whose step adds setting.weight to its state, and use a weight signal that reads 0 through 50 ms of setting.elapsed and 1 afterward. Probe every 10 ms through 100 ms. Then seek the handle back to elapsed 0 and forward to 100 before probing again. The catch-up steps all receive the weight of the final probe because contribution weighs once and tick only changes the setting's times. The rebuilt state differs from the original ten probes, but seekDoubt reports exact because the signal is time-based and the steps are fixed.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/fold/weigh.ts
- size: design
- cause: exactness checks the step interval but ignores frame-dependent step weights
- confidence: sure

## A nested probe can make a stateless lane signal look stateful
- where: src/engine/mix/hosts.ts:142 (laneHost.signal)
- scenario: Have a stateless weight signal on a laned keys voice return the value of a probe into a second mix. When that probe first initializes a setting.keep entry in the second mix, the global kept counter changes during the signal call. The outer voice is permanently marked stateful, leaves its lane, and its subsequent handle seek reports stepped even though the voice itself kept no state.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts, src/engine/mix/signals/blend.ts, src/engine/voice/setting.ts
- size: design
- cause: stateful detection attributes a global counter change to the current voice
- confidence: sure

## A lane signal that throws after keeping state can stay on its lane
- where: src/engine/mix/hosts.ts:142 (laneHost.signal)
- scenario: Probe A and B through a laned keys voice whose weight signal initially returns 1. On a later fill, have the signal initialize a counter with setting.keep for A and throw once immediately after initialization. The record retains the counter, but the throw bypasses stateful detection and the retry retrieves the entry without incrementing the global kept counter. B's signal still returns 1. A later fill can advance A's counter while probing only B. The voice should leave its lane once it keeps state.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: stateful detection runs only after a callback returns successfully
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/refuse.ts

<!-- done: 4 findings, files read: 2 -->
