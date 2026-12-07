## Dropping an unread subject loses its in-progress fade from history
- where: src/engine/voice/fade.ts:124 (leaveVoice)
- scenario: With history enabled and time initialized, start fading a subject before its voice has met it, sync partway through without probing that subject, then drop it. Seek back to the intermediate frame and probe it. The drop deleted the ramp without saving it because there was no held record or completed part, so the subject comes in at full weight instead of the intermediate fade weight.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: history fallback only saves completed parts
- confidence: sure

## Completing a scheduled fade and reversing it leaves automatic out marks disabled
- where: src/engine/voice/fade.ts:327 (beginRise)
- scenario: On a finite voice whose end is anchored to another mark, schedule a manual fade, let the fade begin, and rise while it is still running. The rise restores the voice and clears outAt but leaves outSet true. The placement code subsequently skips recalculating the voice's automatic out time as the anchor moves, unlike a rise made before the scheduled fade starts.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stale manual fade flag
- confidence: likely

## Reversing a fade during an unfinished rise jumps the weight
- where: src/engine/voice/fade.ts:320 (beginRise)
- scenario: With linear 100 ms ramps and no fade-in, fade at 0, rise at 50, fade again at 60, and rise again at 70. Just before the second rise the fade-out multiplier is 0.9 and the previous rise multiplier is 0.7, for a weight of 0.63. The second rise replaces both with a multiplier starting at 0.9, instead of continuing from the current weight.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: second reversal discards the active rise multiplier
- confidence: sure

## A subject fade changes a voice that is already fading
- where: src/engine/voice/fade.ts:30 (fadeVoice)
- scenario: Start a 100 ms whole-voice fade on a voice reaching two subjects, then call fade({ subject: a, over: 0 }) while it is fading. Subject a is removed immediately, although Handle.fade says a voice already fading is left as it is.
- evidence: read
- severity: low
- fix:
- size: line
- cause: subject dispatch bypasses the fading-state guard
- confidence: sure

## A replacing cue can remove its predecessor before the replacement's future start
- where: src/engine/voice/replaces.ts:25 (checkReplaces)
- scenario: Before the first sync, cue a tagged voice on a subject and cue a replacement spring on that subject with start: 500. The caller compares the start to the still-NaN mix clock, passes starts as true, and replace immediately retires the earlier voice. The replacement waits until its future start, although this combination should be rejected at cue time.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: line
- cause: future-start check compares against an uninitialized clock
- confidence: sure

## A subject fade queued before the first sync can stay pending forever
- where: src/engine/voice/fade.ts:47 (fadeSubject)
- scenario: Before the first sync, cue a voice whose start is anchored to another voice, then call fade({ subject: a, over: 100 }). Its unresolved start is Infinity, which nowFor uses as the ramp timestamp. Once the anchor resolves and the voice starts, the stored timestamp is still Infinity. The ramp never reduces the subject's weight or finishes at any finite time.
- evidence: read
- severity: medium
- fix: src/engine/time/now.ts
- size: function
- cause: unresolved start used as a ramp timestamp
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 6 findings, files read: 3 -->
