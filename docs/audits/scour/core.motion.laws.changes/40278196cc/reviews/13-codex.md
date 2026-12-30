## Tape replay loses the unclamped time of a sleeping staggered retarget
- where: src/values/motion/laws/changes.ts:94 (change)
- scenario: Use the sleeping tween in test/engine/time/transport/doze.test.ts with a 150 ms stagger, sync to 100, and retarget the unseen subject while asleep. Seek to before the write, then replay the write and wake on a new branch at 200. The live change saves the subject's -50 ms time before clamping. The tape saves only the clamped 0, and replay already has firstAt so it skips recovering firstUnclamped. Without a recorded wake on the new branch, motionWakeAt adds the 100 ms shift to 0 and releases at voice time 100 instead of 50.
- evidence: read
- severity: medium
- size: line
- cause: tape copy omits firstUnclamped
- confidence: sure

## A wake can put a sleeping set ahead of a set already booked by another mix
- where: src/values/motion/laws/chain.ts:58 (wakeOrder)
- scenario: On mix B, play a 100 ms linear tween from 0 to 0, let it sleep at voice time 1000, and write an untimed set(10). Before waking B, cue the same patch on independent mix A, whose frame count is much higher, meet the subject there and book set(20, 2000). Project B to its wake at 2000, then sync it there. Projection puts the sleeping set last at the tie and shows 10. Live retime compares the unrelated frame numbers, queues the sleeping set first, and the probe shows 20.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: design
- cause: tie ordering compares frame numbers from independent clocks
- confidence: sure

## Rewinding one clock leaves its removed edit baked into another clock's tween
- where: src/values/motion/laws/changes.ts:235 (cut)
- scenario: On mix A, play a zero-valued 100 ms linear tween and retain a frame at voice time 250. On a later frame use set(50, 100) and commit it. Play the same patch from voice time zero on independent mix B and commit to(200, 200), which starts from 50. Seek A to its retained frame at 250. The cut discards A's set and keeps B's foreign change, but keeps its original starting value of 50. It produces 125 at 250 instead of the 100 a tween from the restored zero baseline would produce.
- evidence: read
- severity: medium
- size: design
- cause: retained successors are never rebuilt after removing a predecessor
- confidence: likely

## A nested read during a backdated rebuild sees different stretches in preview and live play
- where: src/values/motion/laws/chain.ts:120 (land)
- scenario: Use the 80 ms set and already committed 200 ms retarget from test/comeback.test.ts. In the easing called at 12% during the rebuild, read the patch at 240 ms, then use that value to choose the easing result. During live commit the 80 ms change stays marked as releasing and the nested read sees the committed 200 ms stretch. During preview, land has already cleared the 80 ms change's marker, so the nested read lands it again, then truncates the chain at the 200 ms change that is being rebuilt. The callback sees the 80 ms stretch at 240 instead, so the preview can disagree with live play.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: preview releases its reentrancy guard before rebuilding successors
- confidence: sure

## Setting a moving packed ordered color to the channel rest drops its velocity
- where: src/values/motion/laws/changes.ts:359 (released)
- scenario: Use the packed ordered color spring setup in test/engine/fold/vec-members.test.ts. Midflight, set the subject to the vector channel's rest, whose ordered member is an empty stack. The inherited landing velocity is already in compact color coordinates. prepare treats it as the tangent of the supplied stack and zeros all four color components because the stack has no layers. The spring starts from the requested value with zero color velocity despite set's promise to keep its velocity.
- evidence: read
- severity: medium
- size: line
- cause: stack preparation reinterprets inherited compact velocity
- confidence: sure

## Seeking one mix can undo a subject drop made by another mix
- where: src/values/motion/laws/changes.ts:200 (rewind)
- scenario: With history on two independent mixes, cue the same tween on A and then B. Advance B through more frames than A, move a subject away from the initial pose, and call B.drop(subject) while B owns the patch. A seek to an earlier retained frame now passes A's frame number to unrelease. It treats B's saved run as an A release after the cut, removes B's history entry, and reinstalls the discarded run in the shared patch. The subject can resume with its pre-drop motion, and B loses the release it needs to seek across its own drop.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: unrelease compares releases from all clocks against one frame number
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 6 findings, files read: 3 -->
