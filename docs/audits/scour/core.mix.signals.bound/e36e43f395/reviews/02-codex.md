## An around signal used by another mix is clipped using the recipient's positions
- where: src/engine/mix/signals/bound.ts:101 (confine)
- scenario: Plot a shared subject at x=0 in mix A and x=10 in mix B. Cue B with `weight: a.around({x: 0, r: 2})`. The signal reads A and returns 1, but the implicit bound uses B and suppresses the voice for that subject.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/around.ts
- size: function
- cause: carried metadata omits the position source
- confidence: sure

## Lane fills can call a finder more than once in the same frame
- where: src/engine/mix/signals/bound.ts:328 (runBounded)
- scenario: Probe a running laned finder voice, change a `level` used by another laned voice, and probe again without syncing. The input change triggers another fill and the finder callback runs again, even though the Finder contract says it runs once per frame. A callback that drains a pending selection can return a different set on the second call. Role marking at line 383 has the same bypass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lane callers bypass the per-frame finder cache
- confidence: sure

## A nested probe can overwrite the remaining indices in a bounded fill
- where: src/engine/mix/signals/bound.ts:339 (runBounded)
- scenario: A laned bounded voice covers several already-met subjects. Its patch probes a fresh subject during the first lane call, and that nested general fold evaluates another bounded voice's finder for the first time that frame. The finder writes into the same `places.found` array. When the outer loop resumes, it can miss subjects in its own bound or call the patch for subjects outside it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared query buffer retained across a user callback
- confidence: sure

## Finder evaluation on a projection uses and mutates the live frame's cache
- where: src/engine/mix/signals/bound.ts:292 (inBound)
- scenario: With lanes off and a finder voice active, probe a projection before the live frame's first probe. The copied voice shares its Bound and the lookup stamps the live frame. If the host changes its selection before the first live probe, that probe still uses the projection's selection.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: projected finder lookup uses live bound state
- confidence: sure

## An always-general bounded voice retains dropped subject records
- where: src/engine/mix/signals/bound.ts:115 (confine)
- scenario: Leave lanes enabled on a mix with no laned channels and keep an eligible all-subject bounded voice active. Repeatedly place, probe at positive weight, and drop subjects. The fold adds each numbered subject's record to reads, but drop does not delete it and the general-only path returns before the only pruning pass. The map grows for the life of the voice even when the host has only one subject at a time.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: function
- cause: strong record cache pruned only by lane marking
- confidence: sure

## A projected drop can leave a subject visible to an around signal
- where: src/engine/mix/signals/around.ts:71 (around)
- scenario: With history, record a drop of a plotted subject, seek back before it, then project forward past it. Use peak(m.around(ball), level(0)) as an all-subject voice's weight. The projected drop masks the index in the copy, but the wrapped around signal reads the live mix's restored index and can give the dropped subject a positive spatial weight.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/mix/signals/reading.ts
- size: design
- cause: signal resolves live places during ahead reads
- confidence: sure

## A negative explicit radius is empty on lanes and positive on the general path
- where: src/engine/mix/signals/bound.ts:300 (inBound)
- scenario: Set an explicit within ball's radius to -2 while a subject one unit away has positive signal weight. The lane query rejects the negative radius. The general and projection branches square it and include the subject.
- evidence: read
- severity: low
- fix:
- size: line
- cause: general membership omits the query's radius sign check
- confidence: sure

## A NaN ball coordinate invalidates every lane probe
- where: src/engine/mix/signals/around.ts:48 (ballsStand)
- scenario: Set a laned around ball's x to NaN while its center is unavailable. After a fill snapshots that value, each successive probe in the same frame triggers another fill even though the host has made no further changes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: NaN snapshots never compare equal
- confidence: sure

## An invalid finder index suppresses a separate clipping warning
- where: src/engine/mix/signals/bound.ts:235 (check)
- scenario: In development a finder returns an out-of-range index and omits a live subject whose weight is positive. The index warning uses the voice's one warning slot. When the later clipping check picks the omitted subject, it emits nothing and disables future checking.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independent diagnostics share a deduplication key
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 9 findings, files read: 2 -->
