## Rest-only role probes let channel callbacks mutate the mix
- where: src/engine/mix/probe.ts:24 (probe)
- scenario: Give a channel a rest value and a custom copy callback that writes the mix's gain after construction. An ordinary probe refuses the write inside the channel callback. A host role probe before the first sync, or on a synced mix with no role voices, calls the same copy callback through roleOf before raising readDepth, so the write succeeds and the side read changes the mix.
- evidence: read
- severity: medium
- size: function
- cause: rest-only shortcut bypasses the read guard
- confidence: sure

## An aside can make atRest reuse a pose from a probe that failed
- where: src/engine/mix/probe.ts:72 (probe)
- scenario: Initialize rest tracking with atRest, then start an off-lane voice on a sum channel with a documented unreported input weight. At weight 1, let its patch probe the same subject with a recursion guard, with the inner patch returning x: 1. The outer patch then throws. After catching the error, set the input weight to 0 and call atRest without advancing the clock. The inner probe is an aside but stamped its non-resting pose, so atRest returns false. No host probe delivered that pose, and a fresh rest fold would weigh the contribution at 0.
- evidence: read
- severity: medium
- size: line
- cause: rest stamp ignores the aside flag
- confidence: likely

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/sent-frames.ts
src/engine/mix/touch.ts

<!-- done: 2 findings, files read: 8 -->
