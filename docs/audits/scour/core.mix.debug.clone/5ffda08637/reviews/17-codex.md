## Copying a nested class instance can split shared references
- where: src/engine/mix/debug/clone.ts:163 (copied)
- scenario: A watched probe supplies an output with `settings` and `model: new Model(settings)`, where the class exposes its settings as an enumerable field. The debugger copies the plain settings object in its main graph, then clones the model on its own. The snapshot has two settings objects where the original and a whole-graph structuredClone each have one. A patch's default history clone has the same problem if an earlier stable getter returns settings, since reading the getter disables the whole-graph fallback.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: standalone native clone bypasses the enclosing graph's identity map
- confidence: sure

## Unlisted mixes retain every primitive subject probed before syncing
- where: src/engine/mix/debug/early-reads.ts:23 (readEarly)
- scenario: A host uses a long-lived mix with `listed: false` to read initial poses for successive string IDs without starting its clock. Each probe inserts its ID into a strong Set that grows with every distinct ID. No registry entry exists to ask whether those subjects are known, yet they are retained until the first sync or collection of the entire mix.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts
- size: line
- cause: early-read tracking runs with listing disabled
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/watch.ts

<!-- done: 2 findings, files read: 4 -->
