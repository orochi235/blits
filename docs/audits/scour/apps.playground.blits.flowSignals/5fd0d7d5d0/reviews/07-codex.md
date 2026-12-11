## Arrow labels can hide the result behind their parameter list
- where: apps/playground/src/blits/flowSignals.ts:83 (bodyOf)
- scenario: A weight such as `(s, { now = Math.max(0, 1) } = {}) => 0.5` compiles, but the default's closing parenthesis stops the regex from stripping the arrow header. The 28-character node label ends within the parameters and never shows the constant weight. A bare Unicode parameter such as `élément` also defeats the header match. The label should use the parsed arrow's body.
- evidence: read
- severity: low
- fix:
- size: function
- cause: regex used for arrow parameter syntax
- confidence: sure

## Computed option keys are drawn as literal option names
- where: apps/playground/src/blits/flowSignals.ts:117 (argText)
- scenario: Inside an expression with `const riseMs = "fallMs"`, compare `lag(level("x"), { [riseMs]: 5 })` with `lag(level("x"), { riseMs: 5 })`. One sets the fall time and the other sets the rise time, but both nodes read `lag(riseMs 5)`. The label should preserve the computed-key brackets.
- evidence: read
- severity: low
- fix:
- size: function
- cause: property formatting discards computed-key syntax
- confidence: sure

## A whole weight loses its wiring port when its signal call uses a browser global
- where: apps/playground/src/blits/flowSignals.ts:264 (Builder.field)
- scenario: Set a voice's weight to `input(() => document.visibilityState === "visible" ? 1 : 0)`. The weight compiles, but its signal node has no usable signal output in Both because `document` is outside the fragment allowlist and the whole-call path returns before saving the weight source. Wrap the same call in a zero-argument factory and the resulting expression node can be wired. Both forms should be reusable as whole weights in the same composition.
- evidence: read
- severity: low
- fix:
- size: function
- cause: whole weights share a fragment-only reuse check
- confidence: sure

## Flow can wire a generator-local expression into a syntax error
- where: apps/playground/src/blits/flowSignals.ts:202 (Builder.signal)
- scenario: Use `(function* () { return lag(level("gain"), { riseMs: yield 100 }); })()` inside a weight factory that advances the generator and returns its final signal. The diagram offers the nested `lag` call for wiring because the free-reference scan sees only compiler helpers. Dragging it onto another voice copies a standalone `yield` into the destination weight, where compilation fails. The generator-local call should lack a wiring port.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fragment reuse ignores generator syntax context
- confidence: sure

## Compact code previews turn the result after a line comment into comment text
- where: apps/playground/src/blits/ast.ts:44 (flatCode)
- scenario: Author a weight with `s => // steady` on one line and `0.5` on the next. This is a valid constant weight. Its flow label becomes `// steady 0.5`, where the result appears to be part of the comment. The preview should preserve the line-comment boundary or omit the comment.
- evidence: read
- severity: low
- fix:
- size: function
- cause: token gaps collapse line comment terminators
- confidence: sure

## A nested span displays two priority settings even though one overwrites the other
- where: apps/playground/src/blits/params.ts:149 (groupParams)
- scenario: Set a child span's span priority to `required` and its placement priority in the parent span to `weak`. The diagram displays both as `priority`. In playback `cueAll` overlays the placement hint on the same spec field, and the engine uses `weak` for the child's own budget too. The display and editor should represent the effective priority, or the implementation should allow the two priorities to act independently.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/app/GroupPanel.tsx, src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: budget and placement priorities share one runtime property
- confidence: sure

## Level nodes label the configured start value as the live value
- where: apps/playground/src/blits/params.ts:159 (levelParams)
- scenario: Open the pointer-glow preset and move the `mouse` level slider. The player updates the level input and the voice reacts, while Flow and Both still show the authored value as `value`. In Flow the live voice weight can already reflect the slider, so the diagram displays inconsistent values along the same signal chain. The node should show the live value or label the authored value as initial.
- evidence: read
- severity: low
- fix:
- size: function
- cause: authored level value has an unqualified label
- confidence: sure

## Errors in imported callback source with CR line endings are pinned to line one
- where: apps/playground/src/blits/expr.ts:83 (syntaxLineOf)
- scenario: Import a composition whose weight code string is `"s => {\r  return 1 + ;\r}"` in JSON. Acorn locates the syntax error on the second author line, but `code.split('\n').length` is 1, so the field diagnostic reports line 1. The upper bound should use the same line terminators as the parser, including standalone carriage returns and JavaScript's Unicode line separators.
- evidence: read
- severity: low
- fix:
- size: line
- cause: line count only recognizes LF
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 8 findings, files read: 4 -->
