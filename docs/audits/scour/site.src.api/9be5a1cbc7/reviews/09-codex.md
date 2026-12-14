## The PatchState reference prints the optional state method as required
- where: site/src/api/print.ts:186 (object)
- scenario: For the exported `PatchState<I, S>` in `src/types/patch.ts`, a caller using a stateless patch can omit `state` when `undefined extends S`. The printer calculates the optional suffix but skips it for method signatures. Both branches display `{ state(subject: I): S }`, so the printed declaration requires the method in both.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts
- size: line
- cause: optional suffix omitted in the method branch
- confidence: sure

## Relative Markdown links with a single word as the path fail the build
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: A prose author writes `[Guide](guides)` to link to the relative `guides` path. The plugin treats the valid relative URL as an API name and throws because no export is called `guides`. The same path written as `./guides` survives.
- evidence: read
- severity: low
- fix: site/src/api/prose.ts
- size: design
- cause: the API target syntax overlaps bare relative URLs
- confidence: sure

## The Signal reference drops the documentation for its call signature
- where: site/src/api/entries.ts:222 (entry)
- scenario: The call signature in `src/types/patch.ts` explains that `Signal` receives its voice's setting and therefore sees that voice's patch state. The reference prints the signature but discards its comment. The interface summary is kept, and the plain inline comment on the signature never becomes a parameter row.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts, site/src/components/ApiEntry.astro
- size: function
- cause: call rendering keeps signature tokens and drops signature prose
- confidence: sure

## The parameter table can give a later overload the earlier overload's parameter contract
- where: site/src/api/entries.ts:113 (params)
- scenario: Use the documented-parameter overload pattern in `site/src/api/entries.test.ts`, with two overloads documenting an `opts?` parameter of different types or with different descriptions, such as separate option objects for a numeric and a color mode. Both call signatures print, but the options table keeps only the first type, prose and deprecation state. It should preserve the separate contracts where the same label describes different parameters.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: function
- cause: deduplication uses only the displayed parameter name
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts
<!-- done: 4 findings, files read: 6 -->
