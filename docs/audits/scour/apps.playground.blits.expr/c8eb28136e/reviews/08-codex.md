## Authored placement animates outside the mix
- where: apps/playground/src/blits/place.ts:28 (writePlaces)
- scenario: Use the playground README's `(s, t) => [s.col + Math.sin(t / 500), s.row]` placement → staging computes the animation for every subject before sync and writes positions directly, so the motion has no voice or patch for the debug panel to inspect. CLAUDE.md requires demo motion to run through blits voices and the sync path to sync only.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/staging.ts, apps/playground/src/blits/compile.ts, apps/playground/README.md
- size: design
- cause: host computes authored motion before sync
- confidence: sure

## A direct pointer weight with a function easing loses its spatial bound
- where: apps/playground/src/blits/pointer.ts:115 (Pointer.aroundIn)
- scenario: Set a weight to `around(6, { ease: u => u * u })` on a grid → the compiler wraps the engine's returned signal to catch easing faults. The engine recognizes a bounding ball only on the weight itself, so this voice is processed as unbounded. The README promises a direct `around` weight bounds its voice, as it does with a named easing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: fault handling wraps the signal that carries the ball
- confidence: sure

## Delay stamps keep a stale grid after a voice is removed
- where: apps/playground/src/blits/stamps.ts:109 (stampDelays)
- scenario: Stamp a flow with the stagger-wave preset, then restamp that flow against a composition with the staggered voice removed → the old stagger node retains its delay grid and spread. A surviving voice whose stagger was removed has those annotations cleared. An absent voice also has no delays to show.
- evidence: read
- severity: low
- fix:
- size: line
- cause: early return bypasses annotation cleanup
- confidence: sure

## A throwing coordinate accessor aborts placement of the whole stage
- where: apps/playground/src/blits/place.ts:30 (writePlaces)
- scenario: Use the lazy-output pattern covered by the function-patch getter test in apps/playground/test/compile.test.ts for a place expression, for example `s => s.index === 1 ? Object.defineProperty([s.col, s.row], '0', { get() { throw Error('missing column'); } }) : [s.col + 1, s.row]` → the second subject throws while its returned pair is read, after the first subject has moved. A sync or Flow preview aborts with later subjects unprocessed. The second subject should keep its grid position and the remaining subjects should still move.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: result validation reads coordinates outside the per-call fault handler
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/place.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 4 findings, files read: 6 -->
