## A nested keep can assign saved state to an unrelated owner after paging
- where: src/engine/voice/setting.ts:40 (keeping)
- scenario: Extend the patch in test/engine/voice/setting.test.ts with an unconditional third keep after the outer keep. On the original read the outer initializer enters the inner keep, so the page stores outer, inner, third. On the first read after unpacking, the outer keep takes the first value without calling its initializer, so the third keep takes the inner value. A patch that reads a property unique to the third state gets undefined instead of its saved value.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: positional restore skips initializer calls that produced nested entries
- confidence: sure

## Fixed-step elapsed time contradicts the public Setting contract
- where: src/engine/voice/setting.ts:139 (VoiceSetting.settle)
- scenario: In the fixed-step catch-up in test/catchup.test.ts, a patch reading setting.elapsed gets a different elapsed value for each interval. The public Setting.elapsed documentation says every fixed step uses the sample's elapsed time and only its timestamp marks the interval end. Code written against that timing contract observes different values.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: line
- cause: public contract still describes frame-level elapsed
- confidence: sure

## A nested probe can redirect the outer patch's keep to another subject
- where: src/engine/voice/setting.ts:15 (keeping)
- scenario: With lanes disabled, one patch reaches subjects A and B. Its A branch calls mix.probe(B) and then calls setting.keep(owner, () => ({ count: 0 })) to increment A's count. The B branch uses the same owner and increments its own count. The nested probe primes the shared VoiceSetting and leaves voice.keepOn pointing to B, so A increments B's record and returns 2 on its first probe instead of 1. After the same nested read, setting.state, elapsed, pass, weight and dt can also refer to B.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/fold/weigh.ts
- size: design
- cause: the setting and its record binding are reused without restoring the outer call
- confidence: sure

## Catch-up steps before a rate write read elapsed from the new clock
- where: src/engine/voice/setting.ts:141 (VoiceSetting.settle)
- scenario: Use a looping 100 ms patch with stepMs 10. Probe at mix time 0, sync to 60 without probing, set the handle rate from 1 to 2, then sync and probe at 70. The tick stamped 40 runs after that write. It reads elapsed 20 by extrapolating the new clock backward from elapsed 60 at timestamp 60. A probe taken at timestamp 40 before the write reads elapsed 40 for the same tick.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: lazy step times use the current clock instead of the clock in force at the tick
- confidence: sure

## Projection copies share mutable subject fade maps with live voices
- where: src/engine/voice/voice.ts:934 (Voice.copy)
- scenario: Fade subject A out with over: 0, capture mix.project(mix.now) while the voice still reaches B, then fade B out with over: 0. The copy shares the existing parted map, so probing B on the captured projection sees the later removal. The write can also go the other way when a read ahead replays a replacement cue and part() adds an entry to a shared parted map.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: shallow copy aliases per-subject fade maps
- confidence: sure

## Seeking to a paused backward freeze restores it as live
- where: src/engine/voice/voice.ts:776 (Voice.stateAt)
- scenario: Cue a 100 ms patch at rate -1 with freeze: 'before'. Sync through its start edge so the handle is frozen, set its rate to 0, then record a frame while it remains paused there. Advance and seek to that recorded frame. Live movement preserves frozen state at the first edge when the rate is zero, but stateAt returns live because heading is zero and freezeAfter is false. The handle reports the wrong state after the seek.
- evidence: read
- severity: low
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: restore loses the freeze side at zero rate
- confidence: likely

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 6 findings, files read: 2 -->
