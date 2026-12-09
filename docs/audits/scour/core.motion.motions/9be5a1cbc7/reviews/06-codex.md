## Tracing unmet subjects leaves their first runs in the live patch indefinitely
- where: src/values/motion/motions.ts:786 (ahead)
- scenario: Cue a scalar tween that reaches string IDs, then trace it for a succession of distinct IDs without probing them live. The trace planner calls `ahead`, which caches each first run in `firsts` even though tracing never numbers those subjects. The live tween retains the IDs and their stretch arrays until explicit release, so read-only queries alone can grow its memory without bound.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: trace planning uses the persistent GPU first-run cache
- confidence: sure

## Reading a sleeping tween can reveal a set before the waking sync
- where: src/values/motion/motions.ts:638 (read)
- scenario: Let a tween settle at 0 and read `mix.inert` as true. Call `patch.set(subject, 20)` without a time, then call `patch.read(subject)` before the next sync. The read applies the pending set at the stale voice time and returns 20. The set is documented to start at the next sync, so the latest-frame read should still return 0. The live sample's dozing fallback can expose the same set through a probe.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: function
- cause: reads apply sleeping changes at their provisional timestamps
- confidence: sure

## A direct read reports movement before the first stretch starts
- where: src/values/motion/motions.ts:639 (read)
- scenario: After a linear 100 ms tween from 0 to 10 has met a subject, read it at voice times -20 and -10 ms. Both values are 0 because time is clamped at the stretch's start, but each read reports velocity 100 units per second. The value is held constant on that interval, so its documented rate of change is 0 there.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts, src/values/motion/laws/spaces.ts
- size: function
- cause: clamped position is paired with the derivative at the unclamped boundary
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 3 findings, files read: 1 -->
