## Subject fades are ignored during a whole-voice fade despite the public contract
- where: src/engine/voice/fade.ts:49 (fadeVoice)
- scenario: Fade a looping voice over 100 ms, then fade its subject A over 0 ms. The next probe still shows A at the whole-voice fade's weight. The Handle.fade contract says a subject fade can start during the whole-voice fade, so A should disappear while B continues fading.
- evidence: read
- severity: medium
- fix: test/engine/voice/fade.test.ts
- size: line
- cause: whole-voice fading state blocks per-subject fades
- confidence: sure

## Reversing a backdated fade can jump an unfinished fade-in forward
- where: src/engine/voice/fade.ts:417 (beginRise)
- scenario: Start a linear 100 ms fade-in at 0, fade out at 40, and rise at 60. At 80 use fade({ at: 20, over: 100 }) and at 90 reverse it with a positive rise duration. The active fade holds the fade-in at 20%, but the reversal merges the stall into [40, 90], making the fade-in jump to 40% even though the fade-out gain is continuous.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: merging backdated stalls discards the earlier start
- confidence: sure

## A projected rise leaves previously rested subjects marked as settled
- where: src/engine/voice/fade.ts:377 (beginRise)
- scenario: Under tape history, use a looping patch on A and B. Start a fade at rest and read a frame where A rests and B keeps the voice alive. Later rise and start another fade at rest while A is producing a non-rest value again. Seek to the first fade and project forward across both calls. The copy has A's restedAt but no restedRecords set, so rise misses A and the next fade suppresses its contribution. Live playback clears A and lets it contribute.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/voice/voice.ts
- size: function
- cause: rest reset depends on an index dropped by lazy copies
- confidence: sure

## The fade options accept deadlines that numeric fades silently discard
- where: src/engine/voice/fade.ts:50 (fadeVoice)
- scenario: Pass the type-correct fade({ at: 100, over: 500, deadline: 200 }). The numeric dispatch drops deadline. The field only applies to the at-rest variant, so a timed fade should reject it at the type level.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: timed and at-rest fades share one options shape
- confidence: sure

## Replacing an owner's only child can retire the owner that the replacement needs
- where: src/engine/voice/replaces.ts:70 (leave)
- scenario: Give a plain owner one tagged spring on A, sync and probe it, then cue an immediate replacement spring on A under the same owner. Replacement retires the old child before enter adopts the new one. orphan sees an empty owner and retires it, leaving the replacement attached to a done owner instead of continuing under it.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts
- size: function
- cause: owner teardown runs before the incoming sibling joins
- confidence: sure

## A replacement can resurrect a tagged voice left quiet under history
- where: src/engine/voice/replaces.ts:70 (leave)
- scenario: Under history, let an owner's tagged finite child on A finish and stay quiet while a sibling plays. Cue a replacement on A, then reverse the owner's clock into the old child's passes. The whole-voice path calls beginFade, which returns immediately for the quiet child, so it can rouse and contribute alongside the replacement. A quiet voice taken out by replacement should stay out on the new branch.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: normal fade guard skips explicitly replaced quiet voices
- confidence: sure

## An onWake listener can re-probe a subject before drop finishes clearing it
- where: src/engine/voice/drop.ts:57 (drop)
- scenario: Sync and probe A on a voice with a stateful patch, then call drop(A) as the first change after that sync. An onWake listener that immediately probes A can read its old per-voice state, because stir notifies listeners before dropIn deletes the records. The listener can also leave a new chain linked to the old records after dropIn runs. A probe from the notification should meet A afresh.
- evidence: read
- severity: medium
- size: function
- cause: synchronous notification precedes subject teardown
- confidence: sure

## A projected subject fade with jump-start easing still contributes after its end
- where: src/engine/voice/fade.ts:104 (parting)
- scenario: On a looping voice use fade.ease { steps: 2, jump: 'start' } and fade A over 100 ms. Project to more than 100 ms after the call. The projection keeps the ramp and evaluates the easing curve at 0, which returns 0.5. A live sync past the same end removes A entirely, as the projection should.
- evidence: read
- severity: medium
- size: line
- cause: completed subject ramps apply easing at their clamped endpoint
- confidence: sure

## Subject fades retain subjects that an explicitly named voice can never reach
- where: src/engine/voice/fade.ts:61 (fadeSubject)
- scenario: Keep a looping voice on A and use a common selection fade handler that sends the selected subject to each track. Each time the host selects a new object from another track, this voice retains that object in parts and then parted even though its fixed subject list excludes it. The set grows for the life of the loop and can retain otherwise collectible objects.
- evidence: read
- severity: low
- size: line
- cause: per-subject fade records are allocated before checking fixed membership
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 9 findings, files read: 3 -->
