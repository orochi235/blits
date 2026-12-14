## Compact code labels erase significant line breaks
- where: apps/playground/src/blits/ast.ts:44 (flatCode)
- scenario: A function patch uses a line comment immediately before its return statement. Flattening replaces the newline after the comment with a space, so the displayed return is part of the comment. Flattening also removes automatic semicolon insertion boundaries between statements, making the displayed code differ from the callback.
- evidence: read
- severity: low
- fix:
- size: function
- cause: token gap normalization ignores significant line breaks
- confidence: sure

## A whole weight using browser globals loses its wiring port
- where: apps/playground/src/blits/flowSignals.ts:265 (Builder.field)
- scenario: A weight of `lag(level("gain"), { riseMs: window.devicePixelRatio > 1 ? 300 : 100 })` compiles in the playground and appears as a signal node. Because `window` is outside the global allowlist, the node has no source entry and cannot be dragged onto a second voice. Putting an equivalent browser-global read in an arrow weight gives it a port. The complete original weight can run in the destination compiler with the same browser globals.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fragment eligibility also gates complete weight source
- confidence: sure

## A literal interpolation hides the actual level dependency
- where: apps/playground/src/blits/flowSignals.ts:97 (staticName)
- scenario: With levels named `band 1` and `band 2`, a weight returning the signal from a level name written as a template with the literal interpolation `band ${1}` always reads `band 1`. The flow draws both levels as dependencies. If `band 1` is removed, the graph still shows `band 2` and omits the missing-level node for the level actually read.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static level names exclude literal substitutions
- confidence: sure

## Arrow parameter syntax can crowd the entire expression body out of its node label
- where: apps/playground/src/blits/flowSignals.ts:83 (bodyOf)
- scenario: Enter `(({ index }) => index % 2 === 0)` as a target or use a subject parameter such as `élément`. The regular expression does not strip the parenthesized arrow or the Unicode identifier, so the 28-character label spends its space on the signature and elides the actual predicate. The same predicate with an unwrapped ASCII parameter displays its body.
- evidence: read
- severity: low
- fix:
- size: function
- cause: regex arrow extraction ignores supported syntax
- confidence: sure

## Syntax errors after carriage returns can be marked on the first line
- where: apps/playground/src/blits/expr.ts:83 (syntaxLineOf)
- scenario: Import an expression whose JSON code string decodes to `() => {\r  return 1 + ;\r}`. JavaScript and Acorn recognize carriage returns as line breaks, and Acorn locates the syntax error on the second authored line. The clamp counts only LF delimiters, so the reported line is 1 instead of 2.
- evidence: read
- severity: low
- fix:
- size: line
- cause: line-count clamp uses different line terminators from the parser
- confidence: sure

## Ordinary keyframe phases can display misleadingly long percentages
- where: apps/playground/src/blits/params.ts:39 (patchParams)
- scenario: Give a keyframe at phase 0.29 an easing override. The flow's parameter label shows `ease · 28.999999999999996%` for the authored 29% stop, which makes the label harder to match to its keyframe and takes up unnecessary space in the diagram.
- evidence: read
- severity: low
- fix:
- size: line
- cause: raw floating-point product used as a display percentage
- confidence: sure

## Truncated labels can split an emoji into an invalid surrogate
- where: apps/playground/src/blits/params.ts:20 (clip)
- scenario: A voice has tags whose joined display starts with 22 ASCII characters followed by an emoji and more text. Clipping the display at 23 UTF-16 code units retains only the emoji's high surrogate before the ellipsis. The user sees a replacement glyph in a tag they entered. Signal labels use the same slicing approach at their 27-unit cutoff.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flowSignals.ts
- size: function
- cause: display truncation can cut through a Unicode character
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 7 findings, files read: 4 -->
