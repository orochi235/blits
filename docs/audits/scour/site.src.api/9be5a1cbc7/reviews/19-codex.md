## Inherited API rows lose concrete generic types
- where: site/src/api/entries.ts:251 (entry)
- scenario: Follow an inherited member such as Moving.at from the reference. Moving<I, O, V> extends Patch<I, O, void>, so its setting is Setting<void, unknown>, but the inherited row is dropped and links resolve to Patch.at with the base interface's free S and H parameters. The derived API should expose the effective type.
- evidence: read
- severity: medium
- fix: site/src/api/links.ts
- size: design
- cause: inherited rows deduplicated without checking type substitution
- confidence: likely

## Inline object signatures drop optional method markers
- where: site/src/api/print.ts:190 (object)
- scenario: Read the reference signature for PatchState<I, S> with S = void. Its true branch accepts {} because state is optional, but the printer renders both branches as { state(subject: I): S }. The displayed true branch should retain state?.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: method formatting omits the computed optional suffix
- confidence: sure

## Chained calls autolink to the first call as if the span ended there
- where: site/src/api/links.ts:64 (resolve)
- scenario: Spell the debugging guide's m.project(time).assess(subject) example with the documented instance spelling mix.project(time).assess(subject). The greedy argument match consumes the second call and the whole span links to Mix.project, even though the final call is Projection.assess. A compound expression should need an explicit link.
- evidence: read
- severity: low
- fix:
- size: function
- cause: call matcher treats everything between the first opening and last closing parenthesis as arguments
- confidence: sure

## Bare relative filenames are rejected as unknown API members
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: An MDX author links to a sibling HTML asset with [Report](report.html), or uses report.html in a reference definition. The filename matches the export.member pattern, so the build throws even though the destination is a relative URL. A sibling file link should keep its relative destination.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: API target syntax overlaps ordinary relative URLs
- confidence: sure

## Markdown code inside an MDX anchor gets a second link
- where: site/src/api/prose.ts:32 (linkExports)
- scenario: Use the raw anchor style already used in site MDX and write <a href="/start/">`Mix`</a> with a Markdown code label. The ancestor is an MDX JSX element, so the plugin wraps Mix in another anchor. Browsers repair nested anchors, breaking the author's intended link around the label.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ancestor guard covers Markdown links only
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
