## Replaying a cue can start a child before its anchored mix time
- where: src/engine/voice/voice.ts:748 (Voice.park)
- scenario: Hold an owner at local time 0 and cue its child with a start anchored to an outside voice's future start at mix time 500. The child's first controls record local start 0 and mix-time floor 500. Seek back before the child's cue and replay it while the owner still reads 0. Park restores the first controls and then clears their floor, so recue's startsAtCue check marks the child live before placement can reapply the floor. The replay should leave the child pending until 500, like the original cue.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: line
- cause: park discards the restored start floor
- confidence: sure

## A fade makes a child waiting on an anchored start show early
- where: src/engine/voice/voice.ts:979 (Voice.unstarted)
- scenario: Hold an owner at local time 0 and anchor a child's start to an outside voice due at mix time 500. While the child is pending, fade it over 100 ms at mix time 100. The child has never begun, and its start floor is 500, but unstarted returns false because the owner's reading equals the child's local start. A regular patch without freeze before can now contribute during the fade even though the child has yet to start.
- evidence: read
- severity: medium
- size: line
- cause: fading start check ignores the mix-time floor
- confidence: sure

## A reverse child shows its last frame before reaching it when an owner remap holds
- where: src/engine/voice/voice.ts:1038 (Voice.hidesPastAt)
- scenario: Give a forward owner the remap plateau at local time 100 used by test/engine/time/owner.test.ts. Cue a 100 ms child at rate -1 with seek 250 and no freeze after. As the owner reaches the plateau, the child is held at elapsed 150, above its last pass. It is hidden immediately before the plateau, but heading becomes zero on the plateau and the child flashes its last frame until the owner moves on. Holding the clock should preserve the same visibility until it reaches its pass.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: a remap hold discards playback direction during visibility checks
- confidence: sure

## A reverse-frozen child restores as live during an owner remap hold
- where: src/engine/voice/voice.ts:930 (Voice.stateAt)
- scenario: Use a forward owner whose remap holds local time 100 between mix times 100 and 300. Give it a 50 ms child at rate -1 with freeze before. Sync to 60 so the child reaches its start and freezes, then to 150 and 200. The live move preserves frozen while the owner holds the child below its start. Seek back to the frame at 150 and stateAt restores live because directionAt returns zero on the plateau. The handle should still report frozen at that frame.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/engine/mix/move.ts
- size: function
- cause: history reconstruction drops the frozen state at zero remap speed
- confidence: sure

## Files read

src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 1 -->
