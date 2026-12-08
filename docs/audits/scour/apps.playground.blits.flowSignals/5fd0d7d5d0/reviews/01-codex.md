## A class's own receiver prevents a self-contained signal from being wired
- where: apps/playground/src/blits/ast.ts:118 (freeReferences)
- scenario: Use `lag(level("a"), { riseMs: (class { static ms = 100; static delay = this.ms }).delay })`. The class supplies its own `this`, but the walker marks it free and Builder withholds the call's wiring source. The call can run unchanged in another expression.
- evidence: read
- severity: low
- fix:
- size: function
- cause: class initializer and static block scopes omit the receiver binding
- confidence: sure

## Inline pointer weights lose ball-change invalidation
- where: apps/playground/src/blits/expr.ts:124 (compileIn)
- scenario: Change a weight from `around(5)` to `(s, set) => around(5)(s, set) * 0.5` with lanes enabled. The wrapper's dependency list omits the ball created by the inline call. The lane engine's ball walk cannot see it, so moving the pointer at the same mix time can leave a cached fill in place where the direct signal would invalidate it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: design
- cause: implicit dependencies track levels only
- confidence: likely

## A throwing input getter escapes the compiler's error handling
- where: apps/playground/src/blits/expr.ts:124 (compileIn)
- scenario: Compile `Object.defineProperty(() => 1, "input", { get() { throw Error("broken"); } })`. Evaluating the expression and checking the prototype succeed, but blits' input wrapper reads the getter outside either compile try block. The exception escapes instead of producing a field error.
- evidence: read
- severity: low
- fix:
- size: function
- cause: input metadata inspection sits outside the compile guard
- confidence: sure

## A thrown Error can send a non-text value to the editor
- where: apps/playground/src/blits/expr.ts:49 (message)
- scenario: A callback throws `Object.assign(new Error(), { message: { reason: "bad value" } })`. The fallback runs, but the fault stores the object as its first message. The fault display renders it directly as a React child and can throw instead of showing the error text.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Error.message is returned without runtime coercion
- confidence: sure

## An authored fit cannot request the engine's unlimited overrun
- where: apps/playground/src/blits/expr.ts:217 (fitPlanOf)
- scenario: Return `{ ...plan, allow: Infinity }` from a custom fit on an over-budget strong span. Blits' built-in uncapped overrun produces exactly this allowance, but the authored result faults and falls back, so weaker children may be skipped instead of running past the budget.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: finite-only validation rejects a supported allowance
- confidence: sure

## A custom fit can corrupt the claims even when the plan falls back
- where: apps/playground/src/blits/expr.ts:235 (compileFit)
- scenario: Call `kids.sort((a, b) => a.natural - b.natural)` in a custom fit to inspect shorter children first, then throw or return an invalid plan. The wrapper restores the original plan but the engine continues settling against the reordered claims array. Per-index rates and skips can be calculated for one child and applied to another.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the plan is copied before running authored code
- confidence: sure

## The flow drops level edges through simple helper aliases
- where: apps/playground/src/blits/flowSignals.ts:158 (Builder.signal)
- scenario: Use `s => { const read = level; return read("amount")(s); }` as a weight. The compiler tracks the level dependency, but the flow only matches direct helper calls, so the amount level disappears from the channel fold. The equivalent direct call draws the edge.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: signal recognition does not resolve helper aliases
- confidence: sure

## A plain argument expression can hide a statically named level
- where: apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)
- scenario: Set a weight to `level("master" + " gain")` with a level named master gain. Playback reads that level, but the graph draws an opaque expression with no level edge because the argument is a binary expression.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static name extraction handles only literal nodes
- confidence: sure

## Reusable signals that use structuredClone lose their output port
- where: apps/playground/src/blits/flowSignals.ts:187 (Builder.signal)
- scenario: Use `gate(level("gain"), structuredClone({ on: 0.8, off: 0.2 }))` in a supported browser. The weight compiles and the signal is self-contained, but the node cannot be dragged onto another weight because the global allowlist omits structuredClone.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete global allowlist
- confidence: sure

## Whitespace in string literals changes when shown in flow labels
- where: apps/playground/src/blits/flowSignals.ts:70 (clip)
- scenario: Use `s => level("lead  voice")(s)` when both lead-space-voice and lead-two-spaces-voice exist. The graph attaches the correct edge, but the expression label displays `level("lead voice")(s)`, which names the other level. Motion and fit parameter previews collapse literal whitespace the same way.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/params.ts
- size: function
- cause: whitespace is normalized without token boundaries
- confidence: sure

## Fit previews fail to extract the body of a parenthesized callback
- where: apps/playground/src/blits/params.ts:114 (fitText)
- scenario: Wrap `(span, kids, plan) => plan` in parentheses. The callback runs identically, but its fit preview changes from `plan` to the clipped signature because Acorn preserves the outer parenthesis node and that node has no body.
- evidence: read
- severity: low
- fix:
- size: function
- cause: preserved parentheses are not unwrapped
- confidence: sure

## An expression that failed to compile can still be wired into another weight
- where: apps/playground/src/blits/flowSignals.ts:234 (Builder.field)
- scenario: Enter `0.5` as the source of a weight expression. The compiler rejects it with "must be a function", but it parses, so the graph publishes it on a signal port. Dragging the port to another voice copies the bad expression because wiring uses the source map and load checks the expression shape. This can break a previously working voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: wiring eligibility checks syntax only
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 12 findings, files read: 4 -->
