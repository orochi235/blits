## Reviving an older cue overwrites the motion run of a newer retired cue
- where: src/engine/voice/gone/revive.ts:396 (reviveVoice)
- scenario: Cue a described spring voice A, probe a subject, and retire A. Reuse the spring for B after A has stopped, drop and re-probe the subject with B at a different starting value, and retire B later. With a short history window, let only A page out, then prepare and seek to a frame after B's probe and before B's retirement using a reviver that returns the original spring for A. B's retirement cleared the motion's live owner, so revival accepts the same patch and unpacks A's run over B's. The seek reactivates B on the overwritten patch and loses its run even though B was still in memory. The seek should restore B with its own run.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage-voice.ts
- size: function
- cause: collision check ignores motion patches held by retired voices
- confidence: sure

## A revived voice cannot change clocks when its store returns frozen records
- where: src/engine/voice/gone/revive.ts:417 (reviveVoice)
- scenario: Use the immutable history store pattern in test/engine/history/revive.test.ts. Change a live described voice's rate, sync another frame, then fade it out and let it page. Prepare and seek to the frame after the rate change and before the fade, with no intervening clock changes. Both revival and rewind retain the full frozen stint array because the selected controls have its full stint count. Changing the revived handle's rate again calls leaving, which assigns into that frozen array and throws. The revived voice should own a writable stint array and accept the new rate.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: revival aliases the store's frozen stint array
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 2 findings, files read: 1 -->
