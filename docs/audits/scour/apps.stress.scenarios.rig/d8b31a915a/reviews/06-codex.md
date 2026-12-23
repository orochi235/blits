## A non-finite position makes the run's worst-error statistic unusable
- where: apps/stress/src/scenarios/rig/scenario.ts:210 (checkpoint)
- scenario: If a sampled pull writes NaN to one position component for an ordinary finite rig pose, the checker records the mismatch but sets posWorst to NaN. Even later samples with finite errors cannot update that statistic, and JSON run records serialize it as null. The oracle should retain an explicit worst-error result for malformed output, as the rotation oracle does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: NaN propagates through the accumulated maximum
- confidence: sure

## Interrupted gait transitions can finish well short of the configured crossfade duration
- where: apps/stress/src/scenarios/rig/scenario.ts:136 (drive)
- scenario: A character that starts a second transition about 200 ms into a fade can have weights [0.5, 0.5, 0] when it switches to the third gait. The next tick subtracts 1/24 from each outgoing clip, adds 1/24 to the incoming clip, then divides by 23/24. Repeating this increases the incoming weight faster every tick and reaches full weight after 17 ticks, about 283 ms instead of the configured 400 ms for a transition to a previously inactive gait. The quick-change branch and three-way gait selection produce this state in the workload.
- evidence: read
- severity: low
- fix:
- size: function
- cause: normalization accelerates the incoming ramp when two clips are fading out
- confidence: sure

## A one-character rig can be drawn left of center in a grid with empty columns
- where: apps/stress/src/scenarios/rig/view.ts:42 (draw)
- scenario: The stress page accepts size 0.1, which makes one character. With a 1200 by 400 canvas the grid calculation reserves two columns, so the only character is centered at x = 300 and the right half is empty. A one-character grid should use one column centered at x = 600.
- evidence: read
- severity: low
- fix:
- size: line
- cause: column count can exceed character count
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 4 -->
