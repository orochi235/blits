## A reverse remap plateau ends a child before it reaches its passes
- where: src/engine/voice/voice.ts:1031 (Voice.directionAt)
- scenario: Give a group a remap that holds its child clock at 150 ms between two moving segments. Cue a 100 ms child at local start 0 with no freeze and a nonzero fade out, starting the group beyond the plateau and running it backward. The child is hidden approaching the plateau, but on it heading returns zero even with pausedWay enabled. The move treats the child as past its forward completion edge, resolves played true and starts a fade. During the fade the same zero direction lets shownAt accept 150, exposing the end pose. The child should stay hidden until the group takes its clock back to 100 ms, then play backward.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/engine/mix/move.ts
- size: function
- cause: remap plateau discards the direction used for visibility
- confidence: sure

## Seeking back before a patch first keeps state changes its fade in
- where: src/engine/voice/voice.ts:660 (Voice.take)
- scenario: Follow test/engine/history/seek/seek.test.ts's late-keep case. Cue a patch with a 300 ms fade in whose at calls setting.keep only once elapsed exceeds 250 ms, seek its handle to 50 at mix time 100, and record reads past the first keep. Seek the mix back to 150 and play to 200. The voice retains its later keeping flag, so the fade counts from the handle seek and gives a different weight than it did at 200 on the original run.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/records/held.ts
- size: design
- cause: stateful classification survives a seek before it took effect
- confidence: sure

## Pausing a pending reverse voice makes it finish at its scheduled start
- where: src/engine/voice/voice.ts:866 (Voice.backs)
- scenario: Cue a 100 ms patch at a future start with rate -1, then set its handle rate to 0 while it is still pending. The pending rate setter poses it at elapsed 0, as documented, but preserves lastWay = -1. At its scheduled start the stopped voice is treated as having reached its reverse completion edge. It resolves played true and retires with the default fade instead of holding its first frame and remaining available to resume.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/move.ts
- size: function
- cause: a paused opening inherits a direction it never played
- confidence: sure

## Fading a waiting child bypasses its anchored start time
- where: src/engine/voice/voice.ts:976 (Voice.unstarted)
- scenario: Hold an owner at rate 0 and anchor its child's start to a scored voice outside the owner starting at mix time 300. While the owner is stationary, the anchor resolves to its current local reading and sets startFloor to 300. Cue the child with no freeze and fade it over 100 ms at mix time 100. It is pending and hidden before the fade. Once fading, unstarted checks only whether the owner has reached the local start, which is already true. A probe during the fade shows the child's first pose even though the whole fade ends before the anchored start.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: fading start check omits the anchor floor
- confidence: sure

## Files read
src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 1 -->
