## The PatchState signature makes its optional state method required
- where: site/src/api/print.ts:180 (object)
- scenario: The first branch of the exported `PatchState<I, S>` in `src/types/patch.ts` declares `state?(subject: I): S` for the case where `S` admits undefined. When the reference prints the branch, the method path ignores the optional flag and emits `state(subject: I): S`. A reader who copies the displayed type can no longer omit state for a stateless patch.
- evidence: read
- severity: medium
- size: line
- cause: method rendering bypasses the optional suffix
- confidence: sure

## Relative Markdown destinations that look like filenames are treated as unresolved API links
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: A site author adds `[Download](sample.json)` to an MDX page next to a relative download. The destination matches the same regex as `Mix.seek`, so the build throws instead of preserving the relative path.
- evidence: read
- severity: medium
- fix: site/src/api/prose.ts, site/README.md
- size: design
- cause: relative filenames and API targets share the same syntax
- confidence: sure

## The reference's documented bare cue() link does not resolve
- where: site/src/api/links.ts:80 (resolve)
- scenario: An author inserts the bare code span `cue()` into a page, following the example in `site/README.md` and the resolver's own comment. The resolver strips the parentheses, finds both `Mix.cue` and `Binding.cue`, and leaves the span unlinked. The documented example needs a qualified name to obey the ambiguity rule.
- evidence: read
- severity: low
- fix: site/src/api/links.ts, site/README.md
- size: line
- cause: example predates a second exported cue method
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 6 -->
