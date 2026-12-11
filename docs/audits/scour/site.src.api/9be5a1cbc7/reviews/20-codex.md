## Inherited member links discard concrete type arguments
- where: site/src/api/entries.ts:273 (inheritedSources initialization)
- scenario: A caller inspecting the `at` method of the `Moving<I, O, V>` patch returned by a motion follows the inherited documentation to `Patch.at`. The derived entry suppresses the instantiated member and the link lands on `Setting<S, H>`, whose independent state and host parameters are unavailable on `Moving`. The derived member's actual parameter type is `Setting<void, unknown>`.
- evidence: read
- severity: medium
- fix: site/src/api/links.ts
- size: design
- cause: inherited row deduplication ignores type argument substitutions
- confidence: likely

## The PatchState signature prints an optional method as required
- where: site/src/api/print.ts:190 (object)
- scenario: In the published `PatchState<I, S>` alias, the branch for states that allow undefined is `{ state?(subject: I): S }`. Its method signature is printed without the question mark, so the reference tells readers that they must supply `state` in the branch where they can leave it out.
- evidence: read
- severity: medium
- size: line
- cause: the method branch drops the optional flag
- confidence: sure

## The code-span resolver treats a chain of calls as one call
- where: site/src/api/links.ts:64 (resolve)
- scenario: An author spelling the debugging guide's projection example as `mix.project(time).assess(subject)` gets a link over the entire expression pointing to `Mix.project`. The span describes the chained call to `Projection.assess`; the resolver should leave the chain to an explicit link.
- evidence: read
- severity: low
- size: function
- cause: the argument matcher consumes past the first call's closing parenthesis
- confidence: sure

## Single-component relative file links fail the site build
- where: site/src/api/prose.ts:14 (named)
- scenario: A page author links to a neighboring file using `[Download the score](score.json)`. Markdown supplies the valid relative URL `score.json`; the plugin interprets it as an API member and throws. The destination should pass through unchanged.
- evidence: read
- severity: medium
- size: design
- cause: relative filenames and API member names share the same target syntax
- confidence: sure

## Auto-linking a code span inside an MDX anchor can nest links
- where: site/src/api/prose.ts:30 (linkExports inlineCode visitor)
- scenario: A page author uses an MDX anchor for an explicit destination, such as `<a href="/guide/">` followed by the Markdown code span for `Mix` and the closing anchor. The ancestor check skips Markdown links but accepts the JSX anchor, so the visitor wraps the span in a second link instead of preserving the author's destination.
- evidence: read
- severity: low
- size: function
- cause: ancestor check omits JSX anchor elements
- confidence: likely

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
