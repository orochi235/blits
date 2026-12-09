## A retarget from a replacement initializer misses the fold that runs the initializer
- where: src/gpu/mirror.ts:215 (Mirror.prepare)
- scenario: Cue a spring over all subjects without stagger and register B before A. After the first fold, drop B and have its next `from` call queue `spring.to(A, 12, 0)`, as the constructor-time initializer test does with another subject. The incremental fold runs B's initializer only while writing dirty rows, after collecting and advancing work. A still renders its old run on that fold. A live fold that samples B and then A applies the already-due retarget to A on the same fold.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: replacement initializers run after due work is collected
- confidence: sure

## A retarget scheduled by a release callback waits a fold even when its subject is sampled later
- where: src/gpu/mirror.ts:204 (Mirror.prepare)
- scenario: Register A then B for a tween with a per-subject duration callback. When A's queued change releases, have that callback queue a change for B at voice time 0. B had an ordinary run when preparation began. The mirror finds B's new notification only after advancing the snapshot of subject numbers, then writes B's previous stretch despite the retarget being due. A CPU fold sampling A then B commits B's new target on that fold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: new work discovered during advance is only repacked
- confidence: sure

## A slot freed during a release callback stays mapped to its dropped subject
- where: src/gpu/mirror.ts:203 (Mirror.prepare)
- scenario: Cue a tween over all subjects without stagger, register A, B and C, and number A and B before the first fold. During A's queued release, have its duration callback drop B and retarget C, which reuses B's slot. The notification arrives after the frame's only recheck. The second pass through work trusts the cached slot-to-row mapping, writes C's run into B's row, and clears the notification. Even the next fold can keep that mapping and leave C on its initial trajectory. The reused slot should be revalidated before its run is assigned or advanced for any row.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: notifications received during advance bypass slot revalidation
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 3 findings, files read: 5 -->
