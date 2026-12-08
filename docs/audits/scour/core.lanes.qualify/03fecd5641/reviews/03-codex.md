## Retired voices leave their around balls in the fill watch list
- where: src/engine/lanes/qualify.ts:348 (retouch)
- scenario: Keep a scalar lane active and repeatedly cue and retire another scalar voice on that channel, each with a fresh `mix.around(ball)` weight → successful incremental joins add the balls, and successful incremental retirements keep all of them. The mix retains one ball per retired voice, checks the growing list on probes, and can refill when a retired voice's ball moves.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incremental retirement leaves ball watches registered
- confidence: sure

## Unbounded off-lane voices prevent bounded read records from being pruned
- where: src/engine/lanes/off.ts:63 (markBounds)
- scenario: Keep a numeric lane, an unbounded off-lane voice, and a bounded off-lane voice active on separate channels. Repeatedly register, probe at positive bounded weight, and drop subjects → the bounded voice's `reads` map retains each dropped record because the unbounded voice makes `markBounds` return before deletion. The cache grows with total churn even at fixed live population.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/fold/contribution.ts
- size: function
- cause: read-record cleanup depends on selective marking
- confidence: sure

## A finder error leaves partial reach marks valid for the rest of the frame
- where: src/engine/lanes/off.ts:54 (markBounds)
- scenario: Keep a numeric lane active alongside an off-lane finder-bounded voice on a separate channel. On an established subject, let the finder return an invalid count, catch the error, correct the finder, and retry the probe before syncing → the retry skips marking because `boundsAt` already matches the frame. The subject can read lanes alone even though the corrected finder includes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame stamp committed before the finder succeeds
- confidence: sure

## Retiring a lane can leave the surviving function voice on a lane that full qualification closes
- where: src/engine/lanes/qualify.ts:500 (relane)
- scenario: Cue a wide function patch and a wide keyframe patch writing the same vector channel, then let the keyframe voice retire while the function voice continues → the incremental path removes the keyframe lane but keeps the function lane. A full qualification with the surviving voice alone closes the channel via `keepCallsOff`, so the same active voice can run its patch during fill or on the general path depending on which qualification path last ran.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incremental removal skips the remaining writers' call eligibility
- confidence: sure

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 4 findings, files read: 2 -->
