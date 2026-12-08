## Class field and static block receivers are mistaken for enclosing dependencies
- where: apps/playground/src/blits/ast.ts:92 (freeReferences)
- scenario: A weight uses `gate(() => new class { gain = 0.8; value = this.gain }.value, 0.2)`. The class supplies the field initializer's receiver, but the analyzer marks `this` as free and the Flow diagram disables wiring the otherwise self-contained gate. Static initializers and static blocks have the same problem.
- evidence: read
- severity: low
- fix:
- size: function
- cause: class initializer scopes lack a receiver binding
- confidence: sure

## A custom fit cannot request the engine's unlimited overrun
- where: apps/playground/src/blits/expr.ts:217 (fitPlanOf)
- scenario: A custom step `(span, kids, plan) => ({ ...plan, allow: Infinity })` asks to keep the children even when they exceed the budget. The engine's own uncapped overrun supplies that value, but the compiler records a fault and returns the original plan, so the span can still skip children.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: finite-only validation for an unbounded allowance
- confidence: sure

## Fit fallback keeps mutations to the span and child claims
- where: apps/playground/src/blits/expr.ts:235 (compileFit)
- scenario: A custom fit sorts `kids` by duration and then throws while building its plan. The wrapper returns the original plan, but it passed the engine's child array by reference. The engine runs its spill and layout logic on the reordered claims and applies the resulting indexes to the original voices. Mutating `span.left` before throwing likewise changes how the fallback plan is interpreted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the incoming plan is isolated from callback mutations
- confidence: sure

## Reading a returned function's input marker can abort compilation
- where: apps/playground/src/blits/expr.ts:127 (compileIn)
- scenario: An expression returns a callable proxy that throws on reading the optional `input` property. Evaluation and the prototype check succeed, but signal registration reads that property outside the try block, so compileExpr throws instead of returning a field error.
- evidence: read
- severity: low
- fix:
- size: function
- cause: signal registration runs outside the compilation error handler
- confidence: sure

## Syntax errors after a valid new.target point at the wrong line
- where: apps/playground/src/blits/expr.ts:72 (syntaxLineOf)
- scenario: A multiline arrow expression reads `new.target` in its first statement and contains an incomplete arithmetic expression on a later line. The Function constructor permits the first statement and rejects the arithmetic. The location parser parses at script scope and rejects `new.target` first, so the editor highlights the valid statement.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/ast.ts
- size: function
- cause: compilation and location parsing use different enclosing contexts
- confidence: sure

## Computed level names disappear from the signal flow
- where: apps/playground/src/blits/flowSignals.ts:162 (Builder.signal)
- scenario: A weight uses `s => level(s.row === 0 ? "top" : "bottom")(s)`. Both sliders change playback, but neither connects to the weight or appears in its channel fold. The extractor only recognizes a string literal or a template without substitutions in the first argument.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no dependency representation for a computed level name
- confidence: sure

## Aliased level calls disappear from the signal flow
- where: apps/playground/src/blits/flowSignals.ts:159 (Builder.signal)
- scenario: A weight uses `s => { const read = level; return read("gain")(s); }`. The compiler tracks the slider as an input and playback follows it, but Flow has no edge from gain to the weight because the call's callee is a local identifier.
- evidence: read
- severity: low
- fix:
- size: design
- cause: call recognition does not resolve local aliases
- confidence: sure

## A broken weight can be wired onto a working voice
- where: apps/playground/src/blits/flowSignals.ts:234 (Builder.field)
- scenario: Set one voice's weight expression to `0.5`. The source parses successfully but fails compilation because a weight expression must evaluate to a function. Flow still publishes a signal output for that expression, and dragging it to a second voice copies code that disables the second voice at compilation.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: copy eligibility checks syntax only
- confidence: sure

## Keyframe easing overrides are missing from the voice parameters
- where: apps/playground/src/blits/params.ts:36 (patchParams)
- scenario: Give a key patch a default `linear` ease and set one keyframe to `ease-in` in the editor. The keyframe overrides the displayed default during playback, but the parameter list shows only the default and the stop count. The list is identical for patches with and without the override.
- evidence: read
- severity: low
- fix:
- size: function
- cause: parameter extraction ignores per-stop easing
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 9 findings, files read: 4 -->
