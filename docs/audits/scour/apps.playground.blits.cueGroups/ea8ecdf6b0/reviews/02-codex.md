## A direct pointer curve drops the levels its easing reads
- where: apps/playground/src/blits/expr.ts:130 (compileIn)
- scenario: Use `around(10, { ease: () => level("gain")() })` as the selector of a two-voice blend. Probe a subject inside the circle, then move the gain slider with playback paused and the pointer still. The guarded pointer signal returns before the compiler registers the level dependency, so the blend's selector cache stays valid and it can keep the old share for that frame. The level update should invalidate the cached share, as it does for a composite selector that invokes the same curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: direct pointer fast path bypasses input dependency registration
- confidence: sure

## A lazily built pointer curve can leave a rejected promise unhandled
- where: apps/playground/src/blits/expr.ts:169 (namesOf)
- scenario: Enter `s => 1 - around(10, { ease: async () => { throw Error("curve") } })(s)` as a weight and put a subject inside the pointer circle. The outer callback is synchronous and builds the curve after capture has ended. Blits' clamp passes the promise through and subtraction converts it to NaN, so the number guard reports a weight fault while the rejection escapes to the browser. The same callback used in a directly returned around signal has its rejection handled by the guarded easing.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: custom easing is guarded only when the pointer signal is returned at compile time
- confidence: sure

## An async expression initializer can reject outside the compiler's error handling
- where: apps/playground/src/blits/expr.ts:122 (compileIn)
- scenario: In the editor, enter `(async () => { throw Error("setup failed") })()` as a weight, accidentally invoking an async initializer while writing the expression. Compiling evaluates the initializer, then reports "must be a function" for the returned promise. The promise is already rejected and no rejection handler was attached, so browsers also dispatch an unhandled rejection. The expression should be refused through the editor's diagnostic without leaking the rejection.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/expr.ts
- size: line
- cause: the compile-time return check drops promises without handling rejection
- confidence: sure

## The blend helper accepts timing and forbidden options on individual members
- where: apps/playground/src/blits/cueBlend.ts:12 (cueBlend)
- scenario: Call the typed helper with two member specs, setting `start: 100` and `within: { x: 0, r: 10 }` only on the second. Both are allowed by its parameter type. The second member cues at the first member's start and without the bound, although one start is shared and bounds are forbidden for every member. The argument type should carry the shared options once and accept only supported per-member options on each member.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: complete voice specs are accepted where the engine takes one shared spec and narrow members
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/spans.ts

<!-- done: 4 findings, files read: 6 -->
