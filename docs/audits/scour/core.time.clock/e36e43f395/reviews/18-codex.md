## A fade backdated before a recovery starts still inherits that recovery's attenuation
- where: src/engine/time/clock.ts:155 (envelope)
- scenario: On a fully visible voice, fade at 100 over 200 ms, then rise at 200 over 1000 ms. At 250, call `fade({ at: 50, over: 1000 })`. The new fade reads the preceding recovery at 50. The recovery had not started then, but `riseWeight` clamps its progress to zero and returns its starting weight of 0.5. The new fade publishes 0.4 at 250, although fading from the full contribution present at 50 gives 0.8.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: historical read extends a recovery backward past its start
- confidence: sure

## A fade-in and a recovery discard the easing curve's endpoint
- where: src/engine/time/clock.ts:97 (fadeInAt)
- scenario: Cue a long voice with `fade: { in: 100, ease: { linear: [0, 0.75] } }`. Its fade weight approaches 0.75 and jumps to 1 at 100 ms because `fadeInAt` skips the curve at progress 1. A fade-out using the same curve reads 0.75 at progress 1, so the same advertised curve gives two different values at the same phase. `riseWeight` makes the same exception and also jumps at completion.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: design
- cause: incoming and outgoing ramps use different endpoint rules
- confidence: sure

## Paged legacy child clocks lose the seeks that separate them
- where: src/engine/time/old-clocks.ts:92 (stintsGiven)
- scenario: In the old format, let an owner reach local time 100 and seek its running child from elapsed 100 to 300 with the default rebuild. Page the controls, then restore them with the new reader. The earlier and current clocks retain their different rebuild counts and the jump in position, but conversion marks both as unsought. When the owner runs backward through local time 100, the child's mark at elapsed 200 is crossed by the jump from 300 to 100. The mark search's seek-crossing path requires `stint.sought`, so the restored child misses a crossing that the same clocks recorded in the current format would find.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts
- size: function
- cause: owned legacy clocks are all classified as continuous writes
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 3 findings, files read: 4 -->
