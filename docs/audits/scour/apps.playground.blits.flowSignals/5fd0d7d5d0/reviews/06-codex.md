## Code previews merge line comments with the code that follows
- where: apps/playground/src/blits/ast.ts:45 (flatCode)
- scenario: A function patch begins its sampler with `() => // glow` and returns `({ glow: 1 })` on the next line. The sampler is valid, but the preview folds the newline to a space and shows the return expression as part of the comment. A block with an intentional newline following `return` can likewise be shown as returning a value when it actually returns undefined.
- evidence: read
- severity: low
- fix:
- size: function
- cause: whitespace folding ignores line comments and line terminators significant to JavaScript
- confidence: sure

## Syntax diagnostics collapse carriage-return line endings onto line one
- where: apps/playground/src/blits/expr.ts:83 (syntaxLineOf)
- scenario: A pasted expression uses carriage-return line endings, with `() => {` on line one and `return 1 + ;` on line two. Acorn locates the syntax error on author line two, but the clamp counts just one author line and highlights line one. JavaScript's Unicode line separators produce the same discrepancy.
- evidence: read
- severity: low
- fix:
- size: line
- cause: diagnostic line count recognizes only LF
- confidence: sure

## A patch callback that failed compilation can still supply a draggable signal
- where: apps/playground/src/blits/flowSignals.ts:251 (Builder.feed)
- scenario: A function patch's sampler is `(lag(level("gain"), { riseMs: 30 }), {})`. Compilation rejects the sampler because it evaluates to an object. The flow still publishes the nested lag call in its code map, so the Both tab offers a drag port for a signal from a rejected sampler. The same rejected expression in a weight leaves its nested lag visible without a drag port.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: callback dependency traversal enables reuse without receiving the field's compilation status
- confidence: sure

## Signal labels display computed option keys as literal keys
- where: apps/playground/src/blits/flowSignals.ts:123 (argText)
- scenario: In `lag(level("gain"), { ["rise" + "Ms"]: 100 })` the option name evaluates to `riseMs`. The signal node prints `"rise" + "Ms" 100` as though the expression itself were the key, dropping the brackets that tell the reader to evaluate it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: object option labels discard the computed-key marker
- confidence: sure

## A keyframe easing label can show a long rounding artifact for an ordinary phase
- where: apps/playground/src/blits/params.ts:39 (patchParams)
- scenario: A keys patch has an ease override on a stop at phase `0.29`. The flow parameter labels it `ease · 28.999999999999996%` even though the authored stop is at 29%. Decimal keyframe phases are accepted by the composition loader and can be entered on the keys timeline.
- evidence: read
- severity: low
- fix:
- size: line
- cause: raw binary floating-point product used for a display percentage
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 5 findings, files read: 4 -->
