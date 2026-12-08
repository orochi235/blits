## A scored announcement is booked once for the full mix and again for every solo
- where: apps/playground/src/blits/compile.ts:92 (compile)
- scenario: Add one announced beat with score "music" and play a composition with two voices. The player's full mix books all three copies of the beat because mix.marks includes every scored announcement on the transport and the booker has no score filter. The event log should book the authored beat once.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/events.ts, src/engine/marks/listed.ts
- size: design
- cause: transport-wide listing includes solo announcements
- confidence: sure

## A generated solo score can collide with an authored score
- where: apps/playground/src/blits/compile.ts:136 (soloScoresOf)
- scenario: Give a voice with ID "v1" score "music" and announce "beat" on that score. Give a full-mix voice an explicit anchor to "beat" on the distinct score "music · solo v1", with no beat authored there. The solo's renamed announcement now answers that full-mix anchor, even though the full composition never supplies it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: generated score names share the authored namespace
- confidence: sure

## Announced beats drift away from their score positions when playback speed changes
- where: apps/playground/src/blits/compile.ts:92 (compile)
- scenario: Announce a beat at score time 1000 ms, then play from the start at half speed. The header still shows the beat at 1000 score ms, but mix.announce fixes it at host time 1000, when the score reads about 500 ms. A voice waiting on that beat starts around 500 score ms too. The authored beat and its dependent voices should retain their score positions.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: design
- cause: composition timestamps passed to a host-clock API
- confidence: sure

## Unlisted inspection mixes still reach debug panel subscribers
- where: apps/playground/src/blits/compile.ts:85 (compile)
- scenario: Open the debug panel and edit the composition. The score and Flow compile temporary mixes with listed false, but mix() publishes each add synchronously and close() publishes a removal later. A panel subscriber receives transient mixes during these read-only compiles despite the option promising to keep them off the panel.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/types/mix.ts
- size: design
- cause: unregistering after unconditional registration
- confidence: sure

## A nested span's score shows the wrong hit and budget times after fitting
- where: apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)
- scenario: Give a nested span a 100 ms seek, a 200 ms hit, and a 600 ms budget, and place it after another child so the outer span fits it while pending. The fitter starts the nested span at local time zero. The header still subtracts the authored 100 ms seek for both the hit and budget, drawing both too early by 100 ms divided by the effective rate.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/types/voice.ts
- size: function
- cause: authored seek used in place of the fitted clock origin
- confidence: sure

## A stopped group's hit at its initial reading is booked but omitted from the score
- where: apps/playground/src/blits/scoreHeaders.ts:71 (hitTimes)
- scenario: Start a rate-zero owner at time zero with a hit at local time zero and a child that stays held. The initial booker scan reaches local time zero and timeAt returns the owner's start for that hit. The header rejects every hit at rate zero, so it shows no tick for the booked hit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: positive-rate gate excludes the stopped clock's initial hit
- confidence: sure

## Files read
apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/stage.ts

<!-- done: 6 findings, files read: 6 -->
