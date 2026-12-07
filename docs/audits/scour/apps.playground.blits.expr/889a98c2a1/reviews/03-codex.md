## A local binding hides a free name in a different scope
- where: apps/playground/src/blits/ast.ts:64 (freeOf)
- scenario: Inside an expression that binds an outer `const speed = 2`, diagram extraction inspects `peak(s => s.col > speed ? 1 : 0, speed => speed)`. The second argument's parameter removes the first argument's free read from the set, so evaluating the diagram's standalone signal fails on the first argument's undefined name.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bindings shared across lexical scopes
- confidence: sure

## A function's constructor property can escape expression fault handling
- where: apps/playground/src/blits/expr.ts:96 (compileIn)
- scenario: `Object.defineProperty(s => 1, "constructor", { get() { throw Error("broken") } })` returns a function successfully, then its getter throws into the caller while the compiler checks its type. The compiler should return a compilation error or accept the synchronous function.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked constructor property access
- confidence: sure

## A thrown object can break the fallback while its error is being formatted
- where: apps/playground/src/blits/expr.ts:51 (message)
- scenario: A weight throws an object whose `Symbol.toPrimitive` and `Symbol.toStringTag` both throw. String conversion throws, then the fallback conversion throws too, so evaluating the weight propagates an exception instead of recording the fault and delivering its fallback.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fallback conversion can run user code
- confidence: sure

## A throwing fit result getter escapes the fit fallback
- where: apps/playground/src/blits/expr.ts:183 (compileFit)
- scenario: A fit returns `({ ...plan, get rate() { throw Error("broken") } })`. The wrapped call succeeds, then validation reads the getter outside the protected call and the fit throws instead of retaining the original plan.
- evidence: read
- severity: low
- fix:
- size: function
- cause: plan inspection outside error handling
- confidence: sure

## The loop handle offers the wrong pass stops under a reverse owner
- where: apps/playground/src/blits/clip.ts:146 (clipOf)
- scenario: Put a forward child at owner time 0 with a 1000 ms patch, seek 250, and loop 2 under a rate -1 owner starting from seek 1250. The child shows 1.25 passes because it is truncated at the owner's start. Its snap stops still include 1.75 and 2.75, so stepping the visible end right twice can change the loop to 3 while the clip stays 1.25 passes long.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: drag stops ignore truncation at the owner's start
- confidence: sure

## Around-based stagger previews query different subject objects from the ones plotted
- where: apps/playground/src/blits/stamps.ts:61 (delaysOf)
- scenario: On a 3×1 dot stage, use `s => around(2)(s) * 100` for stagger. The preview mix plots one subjects array, then the stamp evaluates with newly allocated subjects. Around looks them up by object identity and returns zero for every cell, instead of giving the middle cell 100 ms and the outer cells 50 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview and plotted subjects have different identities
- confidence: sure

## An inline level alias loses history and wake-up tracking
- where: apps/playground/src/blits/expr.ts:156 (levelsReadBy)
- scenario: Refactor `s => level("amount")(s)` into `(() => { const getLevel = level; return s => getLevel("amount")(s); })()`. The same level is still read at runtime, but the wrapper loses its input mark. The level update no longer reports a change through that wrapper, and a history read can use the current level in place of the earlier weight.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency detection matches direct call syntax only
- confidence: sure

## The flow omits dependencies when a signal's callee is parenthesized
- where: apps/playground/src/blits/flowSignals.ts:20 (calleeOf)
- scenario: A weight of `(lag)((level)("gain"), { riseMs: 50 })` compiles and follows the gain level. The graph draws a generic expression with no incoming level edge because the preserved parentheses make both callees ParenthesizedExpression nodes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: callee recognition skips unwrapping
- confidence: sure

## A locally shadowed signal name produces a false flow dependency
- where: apps/playground/src/blits/flowSignals.ts:103 (Builder.signal)
- scenario: Use `s => { const level = name => 1; return level("gain"); }` as a constant weight. The graph still shows the composition's gain level as an input and exposes that level's expression from its node, even though changing the gain control cannot change this weight.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/ast.ts
- size: design
- cause: signal recognition ignores lexical binding
- confidence: sure

## A weight can retain a new pointer circle on every read
- where: apps/playground/src/blits/pointer.ts:46 (Pointer.aroundIn)
- scenario: Use `s => around(3, { ease: t => t * t })(s)`. Each invocation creates a fresh easing function, causing a cache miss for every subject on every frame. All circles stay in the pointer and are revisited on every move, so memory and pointer-move work grow for as long as the composition runs.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded strong cache keyed by easing identity
- confidence: sure

## Failed easing construction leaves a pointer circle behind
- where: apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)
- scenario: Use `s => around(3, { ease: "linera" })(s)`. The engine rejects the unknown easing and the compiler returns the weight fallback, but each failed read leaves a circle in the pointer's move list and never caches a signal. The list grows every frame while the invalid expression remains.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: circle registered before validation
- confidence: sure

## An escaped around identifier leaves the mix without plotted subjects
- where: apps/playground/src/blits/pointer.ts:61 (namesAround)
- scenario: Paste a weight written as `ar\u006fund(3)`. JavaScript resolves the escaped identifier to the bound around function, but textual detection sees no around name and compile skips plotting. The resulting signal weighs every subject zero.
- evidence: read
- severity: low
- fix:
- size: function
- cause: raw source matching skips identifier escapes
- confidence: sure

## Fit validation accepts a plan with no rate for a child
- where: apps/playground/src/blits/expr.ts:167 (isPlan)
- scenario: With one child, a custom fit returns `{ ...plan, rate: [] }`. The wrapper accepts it as a plan, then span layout divides the child's length by an undefined rate and calculates a NaN duration instead of using the original plan.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validation checks array shape without checking child entries
- confidence: sure

## A reverse seek past the end hides a real stagger spread
- where: apps/playground/src/blits/clip.ts:30 (spreadOf)
- scenario: Cue a 100 ms patch backward at rate -1 from seek 150, with no freeze and two subject delays of 0 and 25 ms. Their starting raw times are 150 and 125, so they enter the visible pass at score offsets 50 and 25 ms respectively. The score assigns both offset 0 and draws no spread because both delays are below the seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse spread ignores the upper bound of the visible pass
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts

<!-- done: 14 findings, files read: 7 -->
