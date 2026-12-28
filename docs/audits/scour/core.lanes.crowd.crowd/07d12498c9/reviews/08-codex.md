## A nested probe in a tween easing can discard its crowd contribution
- where: src/engine/lanes/crowd/bare.ts:97 (bareRows)
- scenario: Put a named 0-to-100 tween with custom linear easing in a busy crowd on a numeric sum channel, alongside a stock tween on that channel. Warm up the crowd and fill the subject table to capacity. At the custom tween's midpoint, let its easing probe a previously unseen subject before returning its progress unchanged. The nested probe grows the lane values and copies them before the outer row adds 50. The outer row adds 50 to the discarded array, so the tween's subject reads the contribution as missing for that fill.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: channel buffer captured across a callback that can grow it
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 1 findings, files read: 4 -->
