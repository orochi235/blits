## Crowd law cache keeps every setting used by retired voices
- where: src/engine/lanes/crowd/rows.ts:294 (lawKeyed)
- scenario: Keep one named motion voice active and repeatedly cue and retire other named spring voices with distinct settling times on its channel. Each new law adds a permanent map entry, even after bury and compaction remove its last row. The map should release laws whose rows have all left.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: design
- cause: interned laws have no eviction while any crowd remains
- confidence: sure

## The fast motion fill folds NaN from a signal as a weight
- where: src/engine/lanes/crowd/sample.ts:203 (runMotion)
- scenario: Use a multi-subject tween with a weight callback that returns 1 while the tween is starting, then returns NaN for a subject with an established run. Once the run takes the direct sampling path, NaN passes the weight guard and poisons the subject's numeric channel. The general path treats NaN as silent, and the pending-run path through move also skips the fold.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonpositive test admits NaN
- confidence: sure

## Joining a second voice of a motion patch stops refreshing the first crowd row
- where: src/engine/lanes/crowd/rows.ts:278 (newRow)
- scenario: Cue the same tween patch for two different single named subjects and let both runs reach the fast crowd path. Retarget the first subject. The patch notifies only the second voice's row, so the first row continues to fold its copied stretch and can keep showing the old target. The first subject's row should also be invalidated when its run changes.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/values/motion/motions.ts
- size: design
- cause: crowd joins replace the patch's sole stretch watcher
- confidence: sure

## A regrouped voice that leaves lanes retains its retired crowd
- where: src/engine/lanes/crowd/rows.ts:70 (regroup)
- scenario: Cue a voice that closes a channel lanes had been filling, with many long-lived named voices already on that channel. The surviving voices go to the general path, but each still holds its old seat, which holds the retired crowd's arrays, samples, and peer voices. The old crowd should be collectible after its rows have been handed back.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clearing seats' lanes pointer leaves the voice-to-crowd reference intact
- confidence: sure

## Regroup can inherit idle status from a different set of channels
- where: src/engine/lanes/crowd/rows.ts:106 (join)
- scenario: Place named voices whose channel lists are ["a b"] and ["a", "b"], and let sparse probing put only one crowd to sleep. Trigger a requalification that rebuilds the crowds while retaining both sets of rows. Both lists serialize to "a b", so the second crowd can inherit the first crowd's idle status without adjusting the subjects' idle reach counts. Each crowd should retain the idle state belonging to its own channel list.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ambiguous space-delimited channel key
- confidence: sure

## Files read
src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 5 findings, files read: 2 -->
