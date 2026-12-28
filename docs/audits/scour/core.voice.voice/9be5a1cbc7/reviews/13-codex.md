## A delayed backward cue freezes on the wrong frame while it waits
- where: src/engine/voice/voice.ts:1066 (shownTime)
- scenario: Cue a 100 ms ramp from 0 to 1 with `start: 200`, `rate: -1`, and `freeze: 'before'`. A probe at 199 shows the ramp's value at elapsed 0. At 200 it jumps to the value at elapsed 100. The backward cue defaults to starting at elapsed 100, and freeze-before should show the frame it will start on while it waits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the held-frame path recognizes an explicit seek but omits the implicit reverse start position
- confidence: sure

## Turning a pending endless loop backward makes it finish as soon as it starts
- where: src/engine/voice/voice.ts:841 (Voice constructor)
- scenario: Cue a 100 ms ramp with `loop: true` and a future start, then set the pending handle's rate to -1 before that start. The handle leaves the clock anchored at elapsed 0, but the voice still has the first-pass boundary captured at cue. Its first sync at the start marks it played and fades it out. An otherwise identical cue authored at rate -1 enters the preceding pass and keeps looping.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: design
- cause: first-pass policy is fixed before pending rate changes
- confidence: sure

## A read ahead retains old subject rest flags after replaying a rise
- where: src/engine/voice/voice.ts:1158 (copy)
- scenario: Fade a motion voice with two met subjects at rest and record a frame after only one subject has rested. On the tape, call `rise()`, retarget the motion, and fade it at rest again. Project forward through those calls from the earlier frame. The copied record carries its old rested flag, but the copied voice discarded the set that `beginRise` uses to clear that flag. The second rest fade suppresses that subject immediately, while live playback lets it move and settle again.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/voice/fade.ts
- size: design
- cause: copied records and the rest index are restored independently
- confidence: likely

## A child that first shows during a fade disappears when its owner runs back past its start
- where: src/engine/voice/voice.ts:976 (unstarted)
- scenario: Give a child a start of 300 on its owner's clock, a 400 ms patch and an initial seek of 200. Start a 1,000 ms fade at mix time 0, let the owner carry the child past 300, then reverse the owner so it crosses back below 300 before the fade ends. The child has already shown during the fade and its clock still reads within the patch, but the fading voice never recorded a begun frame, so it is treated as waiting again and vanishes mid-fade. A child faded after it first showed continues through the same reverse crossing.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: crossing the start during a fade does not latch the begun state
- confidence: sure

## Seeking back keeps a voice marked stateful before its first keep call
- where: src/engine/voice/voice.ts:660 (take)
- scenario: In the conditional-keep case in `test/engine/history/seek/seek.test.ts`, a patch first calls `setting.keep` after elapsed 250, fades in over 300 ms, and receives a handle seek at mix time 100. After playing through the first keep and seeking the mix back to 150, the next read at mix time 200 counts the fade from the handle seek. The original read at 200 counted from the voice's start.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: controls omit when keep first became active
- confidence: sure

## Files read

src/engine/voice/voice.ts

<!-- done: 5 findings, files read: 1 -->
