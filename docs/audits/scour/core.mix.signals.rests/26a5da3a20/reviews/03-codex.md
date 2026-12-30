## An already landed unread subject can hide a moving subject's landing time
- where: src/engine/mix/signals/rests.ts:287 (landsIn)
- scenario: A motion voice meets a staggered subject without probing it, then its first-read stretch passes its landing time while another subject is still tweening toward a later target. The unread subject can remain in `met`. If visited before the moving subject, its zero remaining time makes the handle return 0 even though the other subject has a known positive time left.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: treats a landed unread stretch as unknown
- confidence: sure

## A pending numbered run loses its unknown landing time when an unread run has a known duration
- where: src/engine/mix/signals/rests.ts:304 (landsIn)
- scenario: A motion has a numbered subject with a pending retarget and a second, unnumbered GPU-folded subject with 100 ms remaining. The numbered run may land at the next frame. Its unknown timing comes back as 0 from `motionLandsIn`, but the combined result returns 100 ms. The handle promises 0 when the landing time cannot be told, and the unread and GPU paths already preserve that answer when one of their own runs is unknown.
- evidence: read
- severity: medium
- fix: src/values/motion/landing.ts
- size: function
- cause: shares one sentinel for an unknown time and no remaining time
- confidence: likely

## A nested input notification can erase a newer change stamp
- where: src/engine/mix/signals/sleepers.ts:52 (report)
- scenario: Two host inputs have already reported changes. A host calls `touch()` on an `input(read, [a, b])` wrapper. While dispatching the wake for `a`, its listener syncs a separate mix weighted by `b`, then changes `b` and calls `b.touch()`. That mix has just synced, so it has no sleep subscription yet. When the outer report resumes, it writes its older stamp over the nested report's stamp for `b`. The second mix can now report `inert` and sleep with a stale pose, because it no longer sees the change since its sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interleaves input stamping with reentrant wake callbacks
- confidence: sure

## A wake listener can make a second mix wake for a change it already sampled
- where: src/engine/mix/signals/sleepers.ts:55 (report)
- scenario: Two frozen mixes sleep on the same level. In the first mix's wake listener, the host syncs the second mix, probes its updated pose, and checks `inert` again. The second mix registers a new wait for the next level change, but the outer dispatch still has its old weak reference in the snapshot. The dispatch removes the new wait and wakes the second mix again for the value it just sampled.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dispatch snapshot identifies a sleeper without identifying its registration
- confidence: sure

## Files read
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts
<!-- done: 4 findings, files read: 3 -->
