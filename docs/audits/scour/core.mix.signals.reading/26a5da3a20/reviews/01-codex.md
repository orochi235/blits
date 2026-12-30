## A current-time projection loses the selector sample if the live mix probes a later frame first
- where: src/engine/mix/signals/blend.ts:119 (ownBlend)
- scenario: Use the counter selector in test/engine/mix/signals/blend.test.ts with lanes off. Probe a subject at time 0 and save m.project(m.now) without probing the projection. Sync to 16 and probe the same subject live, then probe the saved projection. Its lazy lookup finds the live cell overwritten with the later frame and misses the cached 0.1 selector read. It calls the selector again at time 0 instead of returning the blend weights already published for that frame.
- evidence: read
- severity: medium
- size: function
- cause: lazy projection cache reads mutable live cells
- confidence: sure

## A dry blend read can restart the selector on a sibling that has yet to sample
- where: src/engine/mix/signals/blend.ts:311 (blendedAhead)
- scenario: In the interrupted-frame test in test/engine/mix/signals/blend.test.ts, wrap the level with input(read, [level]) and have read increment a counter from setting.keep, returning level + count / 10. The first member reads the selector and then throws before the second member is reached. Set the level and ask second.read(subject, 10) as in the test. The cache revision correctly forces a fresh read, but the dry setting is seeded from the second member's absent record. It returns the share for count 1 again, while a live retry starts from the blend's shared count and uses count 2.
- evidence: read
- severity: medium
- size: function
- cause: dry reads use member-local keeps instead of shared selector keeps
- confidence: sure

## A follower can put the mix to sleep while another subject is still easing
- where: src/engine/mix/signals/follow.ts:29 (note)
- scenario: Use the frozen keys voice in test/engine/mix/signals/follow-mixes.test.ts with lanes off and a reported per-subject input. Probe A and B while both are at 0. Set B's input to 1, report it, and probe both after syncing one short frame so B is partway through a 100 ms slew. On the next frame probe only A, for example while B is temporarily outside the viewport. A's settled read sets readAt for the whole follower and B's movedAt is from the previous frame. The mix reports inert even though B's last published weight is partway through the transition and B needs more time when probed again.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts, src/engine/voice/drop.ts
- size: design
- cause: frame-wide follower notes forget unsettled subjects omitted from the latest frame
- confidence: sure

## Projecting the first frame after a follower wakes counts the sleep as movement
- where: src/engine/mix/signals/follow.ts:34 (gapOf)
- scenario: Use the no-history frozen voice and level from the long-sleep tests in test/engine/mix/inert-signals.test.ts. Probe it at 200 with level 0, read inert, and set the level to 1. Project to 60000 before the real sync and probe the same subject. The projection reads the gap since 200 and lands the slew at 1, whereas syncing to 60000 and probing live keeps the weight at 0 on that first wake frame. The copy does not carry the asleep flag or its own wake cutoff, and gapOf consults only the original mix's last completed wake.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/mix/signals/signals.ts, src/engine/mix/move.ts
- size: design
- cause: projection follower timing omits the pending wake
- confidence: sure

## A live handle read inside a historical projection uses historical spatial inputs
- where: src/engine/mix/signals/reading.ts:66 (readLive)
- scenario: Adapt the nested live probe in test/engine/mix/signals/around.test.ts to ask a live handle for read(dot, 10) inside the observer's projected patch. Give the handle a stateless function patch with velocity whose returned value is setting.weight, and an around weight wrapped in peak as in the test. After dropping dot live, ask for the observer at the historical frame where dot was inside the ball. The live handle has no published weight for dot, so weightAhead evaluates around with the enclosing projection's positions and returns the historical weight. The same handle read outside the projection uses the live positions and returns zero weight.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: handle reads do not suspend the enclosing projection context
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 5 findings, files read: 4 -->
