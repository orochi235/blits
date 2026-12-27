## Paged history keeps every completed cue in the departed index
- where: src/engine/voice/gone/departed.ts:80 (departureReach)
- scenario: Run a long-lived mix with a history store and repeatedly cue the same short, revivable voice with the same name, score, tags and channels, syncing until each pages out. The store takes the full voices, but the reach stays at negative infinity, so every departure with a finite mark stays in both the bucket's ahead list and the index's all set. Memory grows with completed cues and each anchor query scans that growing set. Records needed for old next lookups should be served from paged history with bounded in-memory retention.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/time/resolve.ts
- size: design
- cause: store reach used as memory retention reach
- confidence: sure

## A late cue's next out anchor skips departed marks between its start and now
- where: src/engine/voice/gone/departed.ts:225 (DepartedIndex.pass)
- scenario: Cue three short same-name sources without history whose ends are 10, 20 and 30, then advance past all three. Cue a looping follower with an anchored start of 15 and an out anchor on the next source end. The pending follower asks from 15, so 20 is the next end. Departure compaction has dropped the middle source and the departure cutoff also rejects retained ends before now. The follower misses the out anchor even though the same placement against sources still in the gone list resolves to 20.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: pruning uses mix time instead of the pending anchor's lower bound
- confidence: sure

## Syncing one mix can expire another transport's motion releases
- where: src/engine/voice/gone/lives.ts:124 (expireReleased)
- scenario: Extend the shared-patch case in test/lifecycle.test.ts where a second mix cues the patch and drops a subject. Give the mixes separate history-enabled transports, change and probe the subject's run, then drop it on the second mix. Sync the first transport far ahead while leaving the second within its history window. The first transport walks its playing patches and expires the second mix's saved run using its own reach and frame table. Without a store, a seek on the second mix to before the drop loses the run it should restore.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: expiration ignores the release owner's timeline
- confidence: sure

## An owned departure drops the start floor used by live mark lookup
- where: src/engine/voice/gone/departed.ts:110 (DepartedIndex.add)
- scenario: Place an owned child using a scored start anchor while the owner is paused. The anchor can resolve to the held owner time with a later mix-time floor, which startOf uses so the child and its start mark cannot precede that floor. Once the child leaves while its owner still plays, its departure saves only the raw owner time. An explicit score query from outside the owner can then resolve the child's start to the earlier clock crossing instead of the floor.
- evidence: read
- severity: medium
- size: function
- cause: departed start omits the mix-time placement floor
- confidence: likely

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/release.ts

<!-- done: 4 findings, files read: 3 -->
