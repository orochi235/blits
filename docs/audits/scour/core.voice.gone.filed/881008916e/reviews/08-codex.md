## A paused mix can retain a retired group's subjects indefinitely
- where: src/engine/voice/gone/filed.ts:165 (unfile)
- scenario: With history disabled, cue a voice naming 10,000 object subjects and probe all of them. Pause the mix, cut the voice, and sync to commit the cut. The last voice queues the group for cleanup, and that frame's sweep removes only 4,096 listings. Release the host's references and keep syncing the paused mix. Held syncs that do not move the mix skip the sweep, so the dead group's strong subject list survives until the mix moves again. Cleanup should make progress during those syncs.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: deferred index cleanup tied to movement
- confidence: sure

## Aging out paused frames drops voices still needed at earlier mix times
- where: src/engine/voice/gone/gone.ts:133 (expireGone)
- scenario: Use an in-memory tape with 100 ms of history. Play a voice through mix time 60, pause at 80, cut the voice, and keep syncing at rate 0 until the early frames at 80 age out. Seeking to 60 still lands on a retained frame, but the voice has been removed from `mix.gone` and the backward seek cannot restore it. Aging out frames at 80 should leave the voice available to the retained frames before 80 where it played.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-time frame cutoff treated as a cutoff for the whole voice
- confidence: sure

## A paused grid mix never expires voices cued and cut during the hold
- where: src/engine/voice/gone/gone.ts:132 (expireGone)
- scenario: Use a mix with a 20 ms grid and 100 ms of history. Pause its transport at 35 ms after syncing directly there from 0. Keep syncing and repeatedly cue and cut short-lived voices during the hold. Their decisions are stamped at sampled time 20, while the frames that age out are stamped at transport time 35. The lookup for a retained frame exactly at 20 finds none and the time cutoff never advances. The gone list grows with every cut even after all frames that could show those voices have expired.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: paused frame lookup uses rounded sample time
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 3 findings, files read: 2 -->
