## Parameter tables discard later overloads' distinct information for a reused name
- where: site/src/api/entries.ts:110 (params)
- scenario: Add documented `opts` parameters to the two overloads of `color`, with the second documenting what its options do for an explicitly supplied blend rule. Both signatures can carry separate prose, but the shared table keeps only the first `opts?` row. The same collision silently drops a later inline field with the same displayed path even when its type changes. The table should retain the distinct parameter information for the overload that accepts it.
- evidence: read
- severity: low
- fix:
- size: design
- cause: deduplication compares only the displayed parameter name
- confidence: sure

## Markdown links to ordinary relative paths can fail the site build
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: Write `[API reference](reference)` on a root-level site page to navigate to the existing `reference` route. The plugin classifies the relative path as an export, finds no export named `reference`, and throws during the build instead of preserving the relative link. A reference-style link with the same destination fails through the same helper.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: bare URL syntax is treated as exclusive to API targets
- confidence: sure

## The PatchState signature prints an optional method as required
- where: site/src/api/print.ts:186 (object)
- scenario: Read the exported `PatchState<I, S>` reference to see whether callers must supply a state factory. For `S = void`, the true branch accepts an object without `state`, but the printer computes the child's optional marker and drops it on the method path. Both branches display a required `state(subject: I): S`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: method rendering omits the optional marker
- confidence: sure

## Named API links reject public properties of exported constants
- where: site/src/api/links.ts:94 (target)
- scenario: A site author links to `LAYER.mix`, a public property used by callers and named in the changelog, with `[mix mode](LAYER.mix)`. The API reference prints that property in the `LAYER` signature, but `target` searches only member rows and inherited rows, and constants have neither. The Markdown plugin throws instead of linking to the property or the owning constant's signature.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: design
- cause: named member resolution only indexes class and interface rows
- confidence: sure

A broad context search incidentally surfaced unrelated historical audit excerpts after the first three findings had been written. I did not open those reports or use their excerpts as evidence.

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts
<!-- done: 4 findings, files read: 6 -->
