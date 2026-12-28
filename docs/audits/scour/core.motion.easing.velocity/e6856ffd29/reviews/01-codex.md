## An owner remap can pass validation and then turn its children's clock backward at the end
- where: src/values/motion/easing/remap.ts:54 (forward)
- scenario: Give an owner a one-day window and a function curve u => u * 1.0000000005. Both endpoint checks and every monotonicity sample pass. In the final 0.04 ms of owner time the children read past the window end, then childTime snaps them back to that end. A child's start just beyond the window can be reached in this overshoot even though ownTime schedules it only after the pass. An accepted owner remap must keep its children's clock nondecreasing across the join.
- evidence: read
- severity: low
- size: function
- cause: endpoint tolerance permits a reversal where the curve joins the clock extension
- confidence: sure

## An omitted velocity throws for a channel named constructor
- where: src/values/motion/easing/velocity.ts:200 (fnRead)
- scenario: Register a numeric channel named constructor, then cue a function patch with writes: ['constructor'], at returning { constructor: 1 }, and velocity returning {}. After a probe, a handle read or tagged velocity query gets Object.prototype.constructor from the velocity result and calls rate.map on it. An omitted per-channel velocity should return undefined.
- evidence: read
- severity: medium
- size: line
- cause: inherited property mistaken for a returned velocity
- confidence: sure

## A backward loop seam converts quaternion rates using the wrong rotation
- where: src/values/motion/easing/velocity.ts:256 (velocityUnder)
- scenario: Loop a 1000 ms function patch on a quat channel, turning from identity to [1, 0, 0, 0] at constant angular speed, with its analytic quaternion derivative as velocity. At a backward seam, fnRead returns the phase-zero identity and the phase-one derivative [0, 0, 0, -π/2]. velocityUnder converts that derivative using the identity and produces zero angular speed, so a tagged velocity query or replacement loses the actual backward spin of π radians per second.
- evidence: read
- severity: medium
- size: function
- cause: the sampled rotation and the leaving derivative come from opposite sides of the seam
- confidence: sure

## A spread copy can bypass its snapshotted wave plan
- where: src/values/motion/easing/wave.ts:182 (at)
- scenario: Spread a depth-1 square wave into a copy with a depth-2 wave options object. Cue the copy, which snapshots depth 2. Reassign the copy's wave field to the original wave's options, a valid assignment on the inferred spread-copy type when the field is typed as NonNullable<typeof original.wave>. CPU sampling now takes the closed-over depth-1 plan, while wavePlanOf still returns the cached depth-2 plan to trace and GPU callers. The copy should keep the depth-2 plan taken on its first cue.
- evidence: read
- severity: low
- size: line
- cause: options identity shortcut bypasses the per-patch plan cache
- confidence: sure

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 4 findings, files read: 3 -->
