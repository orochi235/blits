## A custom fit rejects an unbounded overrun plan
- where: apps/playground/src/blits/expr.ts:217 (fitPlanOf)
- scenario: A custom span fit returns `{ ...plan, allow: Infinity }` to let its children finish past the budget → the playground records a fault and restores the old plan, whereas the engine's uncapped `overrun()` returns exactly that allowance.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: finite-only validation of the engine's unbounded allowance
- confidence: sure

## Class fields and static blocks are treated as capturing an enclosing receiver
- where: apps/playground/src/blits/ast.ts:118 (freeReferences)
- scenario: A weight contains `gate(() => new (class { gain = 0.8; value = this.gain })().value, 0.5)` → the flow builder omits the gate's reusable source because the class field's `this` is reported free. It refers to the new instance and the gate call works on its own. A static initializer using `this` similarly has a class receiver.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: missing receiver bindings for class initializers
- confidence: sure

## A failed custom fit can still change where children are laid out
- where: apps/playground/src/blits/expr.ts:235 (compileFit)
- scenario: A custom fit sets `kids[0].natural = 0` while experimenting with the layout, then throws → the wrapper restores the incoming plan but leaves the engine's first claim with zero duration. In a queued span, the next child can start at the same time as the first instead of after it because the engine reuses the mutated claims.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: fallback isolates the plan but passes the live span and child claims
- confidence: sure

## An error with an object message can crash the fault display
- where: apps/playground/src/blits/expr.ts:49 (message)
- scenario: A weight throws an `Error` whose `message` was assigned an object with diagnostic details → the fault handler returns that object as `first`, and the React fault line renders it directly as a child and throws. The fault should stay local to the expression and be reported as text.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: unvalidated Error.message returned as text
- confidence: sure

## A throwing input getter escapes expression compilation
- where: apps/playground/src/blits/expr.ts:126 (compileIn)
- scenario: A weight expression returns `Object.defineProperty(() => 1, "input", { get() { throw Error("broken"); } })` → compilation escapes with the getter's exception when blits inspects the returned function's input marker. The caller expects a field compilation error it can display while the other voices continue.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: signal metadata registration outside the compile error handler
- confidence: sure

## Reusing a signal that captures a private field produces invalid source
- where: apps/playground/src/blits/ast.ts:89 (freeReferences)
- scenario: A weight uses `new (class { #gain = 0.8; make() { return gate(o => o.#gain, 0.5); } })().make()` → flow offers the inner gate as a reusable signal because the noncomputed member name is ignored. Wiring it to another voice copies `gate(o => o.#gain, 0.5)`, which cannot parse outside the declaring class.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: private member names treated as ordinary property names
- confidence: sure

## A level addressed through a constant disappears from its channel fold
- where: apps/playground/src/blits/flowSignals.ts:162 (Builder.signal)
- scenario: A voice weight is `s => { const name = "gain"; return level(name)(s); }` → changing the gain slider changes the voice, but the flow has no dependency from gain to the weight, and the channel fold leaves gain out entirely. Only a literal or a template without substitutions establishes that edge.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: literal-only level dependency resolution
- confidence: sure

## The flow shows a frame-gap step override as a zero-millisecond interval
- where: apps/playground/src/blits/params.ts:139 (voiceParams)
- scenario: A stateful voice sets `stepMs: 0` to override a fixed mix interval → its flow parameter says `step 0 ms` even though it takes one step per frame using the actual frame gap.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: frame-gap sentinel formatted as an interval
- confidence: sure

## A non-callable weight expression is exposed as a reusable signal
- where: apps/playground/src/blits/flowSignals.ts:234 (Builder.field)
- scenario: A user enters `0.5` as the source of a custom weight → compileExpr reports “must be a function,” but the flow still exposes a signal output because the expression parses. Dragging that output onto a working voice replaces its weight with the invalid expression and prevents the destination voice from cueing.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: source eligibility uses parse success without the field's compile result
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 9 findings, files read: 4 -->
