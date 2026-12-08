## A failed lane fill is accepted as complete on the next probe
- where: src/engine/lanes/lanes.ts:330 (current)
- scenario: After a successful frame with busy lanes, a laned function patch throws during the next frame's fill. The caller catches it and retries the probe at the same time. With input and motion stamps unchanged, the retry accepts the failed fill and can return the reset or partially folded pose instead of retrying the fill.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: completion stamp written before patch calls
- confidence: sure

## Retrying a probe after a first-call exception skips newly met voices
- where: src/engine/lanes/meet.ts:126 (meet)
- scenario: A previously numbered subject meets a new tail function voice on a busy lane, and its first patch call throws once. Catch the error and probe that subject again at the same time. The lane position and SEEN stamp already indicate a completed meeting, but the channel contribution was never folded and the subject was never sent to the general path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: meeting committed before the patch call succeeds
- confidence: sure

## A nested probe can change the weight of an outer first-call fold
- where: src/engine/lanes/meet.ts:190 (foldNow)
- scenario: Two numbered subjects first meet the same new function voice whose stagger produces different fade weights. While evaluating its patch for the first subject, probe the second subject in that mix. The inner first-call fold uses the same Arg buffer and leaves its weight there. The outer patch then returns, and its delta is folded with the second subject's weight instead of its own.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: function
- cause: first-call fold leaves lane preparation reentrant
- confidence: sure

## A level change during a fill can leave later probes reading the old level
- where: src/engine/lanes/lanes.ts:330 (current)
- scenario: A busy lane reads a level signal at weight 1. A later laned function patch calls the same level's set(0). Probe another already numbered subject at the same mix time. The fill caches the new input stamp even though the earlier lane used the old value, so the second probe can still include the contribution at weight 1.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: input stamp captured after callbacks mutate inputs
- confidence: sure

## Incremental lane retirement keeps watching balls from expired voices
- where: src/engine/lanes/lanes.ts:359 (begin)
- scenario: Keep one numeric lane active and repeatedly cue, probe, and retire another laned voice on the same channel with a fresh around ball each time. When these changes take the incremental path, its ball is appended on cue and never removed on retirement. The mix retains every expired ball and checks all of them on subsequent probes until a full qualification happens.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: function
- cause: incremental qualification adds ball watches without removing them
- confidence: sure

## Cueing and expiring voices without probing accumulates retired voices
- where: src/engine/lanes/lanes.ts:279 (touch)
- scenario: A host with history disabled keeps syncing and cueing short-lived voices while its view is hidden and it makes no probes or pulls. Every cue and retirement queues a strong reference to its voice. The mix prunes the expired voices from its live lists, but this array retains all of them until the host reads again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts
- size: design
- cause: pending touches retain obsolete voices until a read
- confidence: sure

## Files read
src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts
<!-- done: 6 findings, files read: 4 -->
