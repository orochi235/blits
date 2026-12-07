## A nested binding can hide a free reference in a copied signal
- where: apps/playground/src/blits/ast.ts:12 (freeOf)
- scenario: In `(s, t) => gate(() => s.col + [1].map(s => s)[0], 2)(s, t)`, the inner map parameter erases the gate callback's free reference to the subject. The flow offers the gate as reusable code, but the extracted signal no longer has the subject binding.
- evidence: read
- severity: medium
- size: design
- cause: all bindings share one set regardless of lexical scope
- confidence: sure

## Level aliases lose input tracking in compiled expressions
- where: apps/playground/src/blits/expr.ts:155 (levelsReadBy)
- scenario: `s => (0, level)("gain")(s)` and `s => { const read = level; return read("gain")(s); }` read the slider during playback. Neither matches the direct-call regex, so the wrapper carries no level dependency and a historical read can use the live level instead of replaying its previous answer.
- evidence: read
- severity: medium
- size: function
- cause: detection only recognizes direct calls in source text
- confidence: likely

## A throwing plan getter escapes the fit fallback
- where: apps/playground/src/blits/expr.ts:182 (compileFit)
- scenario: A custom fit returning `{ ...plan, get rate() { throw new Error("bad rate"); } }` returns normally from the compiled function. Validation reads the getter after that function's catch has exited, so fit throws instead of recording the fault and using the supplied plan.
- evidence: read
- severity: low
- size: function
- cause: plan validation runs outside the fault handler
- confidence: sure

## Malformed fit plans pass validation and poison span timings
- where: apps/playground/src/blits/expr.ts:162 (isPlan)
- scenario: A custom fit returning `{ ...plan, rate: [] }` for a span with children passes the shape check. The engine divides each child's natural duration by an undefined rate and assigns NaN as its effective rate instead of falling back to the original plan.
- evidence: read
- severity: medium
- size: function
- cause: plan array contents and lengths are unchecked
- confidence: sure

## An around-based stagger preview reads every plotted position as missing
- where: apps/playground/src/blits/stamps.ts:61 (delaysOf)
- scenario: On a 3×1 dot stage, a stagger of `s => 100 * around(1)(s)` should show 100 ms in the middle. The preview scope plots one set of subject objects, then delaysOf supplies newly allocated subjects. Mix.around looks up the objects by identity, returns zero for all three, and the flow shows no spread. A target using around similarly excludes the wrong subjects.
- evidence: read
- severity: medium
- size: function
- cause: preview evaluation uses different subject identities from the plot
- confidence: sure

## A dynamic radius makes the pointer's circle collection grow without bound
- where: apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)
- scenario: A weight that reads a continuously changing radius, such as `s => around(1 + performance.now() / 1000)(s)`, adds a cache entry and circle on each evaluation. Each pointer move then visits every obsolete circle. An inline easing function recreated on each call has the same effect even at a fixed radius.
- evidence: read
- severity: medium
- size: design
- cause: permanent cache entries keyed by unrestricted radii and easing identities
- confidence: sure

## An invalid easing leaves an unused circle behind on every retry
- where: apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)
- scenario: While editing a weight to `s => around(3, { ease: "smooth" })(s)`, the engine rejects the unrecognized easing. The expression wrapper falls back and retries on future probes, but the circle pushed before each throw remains in the pointer's move list.
- evidence: read
- severity: medium
- size: line
- cause: the circle is registered before signal creation succeeds
- confidence: sure

## Escaped around identifiers compile without plotting subjects
- where: apps/playground/src/blits/pointer.ts:61 (namesAround)
- scenario: A composition whose weight source is `\u0061round(3)` refers to the injected around function. The raw-text scan misses it, so compile skips plot and the resulting signal returns zero even at the pointer center.
- evidence: read
- severity: low
- size: function
- cause: raw-text matching ignores JavaScript identifier escapes
- confidence: sure

## Shadowed helper calls create false dependencies in the flow diagram
- where: apps/playground/src/blits/flowSignals.ts:102 (Builder.signal)
- scenario: A weight `s => { const level = () => 1; return level("gain"); }` never reads a composition level. The diagram shows a connection from the gain slider, or a missing-level fault if there is no gain slider, because it recognizes the local call as the injected helper.
- evidence: read
- severity: medium
- size: design
- cause: call recognition ignores lexical bindings
- confidence: sure

## The flow parser accepts signal expressions the strict compiler rejects
- where: apps/playground/src/blits/flowSignals.ts:48 (parse)
- scenario: A weight `gate(function (x, x) { return 1; }, 0.5)` parses in the flow's non-strict context and offers a reusable gate node. The expression compiler runs in strict mode and rejects the duplicate parameters.
- evidence: read
- severity: low
- size: function
- cause: the flow and compiler parse different syntactic contexts
- confidence: sure

## A reverse owner's clip drops the gap from a child's negative seek
- where: apps/playground/src/blits/clip.ts:169 (entryOf)
- scenario: A reverse owner starts at score time 0 with seek 1000 and rate −1. Its child is cued at owner time 100 with rate 1, a 400 ms pass, and seek −200. The child reads 400 at score time 300 and 0 at 700, before its cue mark at 900. Clamping the cue to zero makes the clip draw the pass at 500–900 instead of 300–700.
- evidence: read
- severity: medium
- size: function
- cause: cue clamping discards the offset between the cue and the playable interval
- confidence: sure

## A paused voice sought outside its pass is drawn as playing forever
- where: apps/playground/src/blits/clip.ts:74 (playOf)
- scenario: A voice with one 400 ms pass, rate 0, seek −200, and no freeze never reaches the start of its patch. The score renders an open-ended solid clip because the zero-rate branch returns infinite passes without checking whether the seek is playable.
- evidence: read
- severity: medium
- size: function
- cause: zero-rate handling bypasses seek bounds
- confidence: sure

## A throwing error description can take down expression evaluation
- where: apps/playground/src/blits/expr.ts:46 (message)
- scenario: A weight throws an Error subclass whose message getter throws. The weight wrapper catches the first error, then reading its message throws out of the handler and prevents the promised fallback from returning.
- evidence: read
- severity: low
- size: function
- cause: reading Error.message is outside the guarded conversion
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 13 findings, files read: 7 -->
