## The PatchState signature makes its optional state factory look required
- where: site/src/api/print.ts:186 (object)
- scenario: For a patch with no per-subject state, src/types/patch.ts permits omitting the factory through the `{ state?(subject: I): S }` arm of PatchState. The reference prints that arm as `{ state(subject: I): S }` because the method-signature branch drops the optional marker.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts
- size: line
- cause: reflection method printing ignores optional flags
- confidence: sure

## Glossary prose links channel methods and pose fields to unrelated functions
- where: site/src/api/links.ts:76 (resolve)
- scenario: The bare `scale` in site/src/pages/glossary.mdx's custom-channel description denotes Channel.scale, and the `scale` in site/src/pages/start.mdx's kit description denotes a pose field. Both link to the exported signal function `scale` on the signal page. The automatic resolver takes an exact export match without any way for prose authors to preserve the bare code span.
- evidence: read
- severity: low
- fix: site/src/api/prose.ts, site/src/pages/glossary.mdx, site/src/pages/start.mdx
- size: function
- cause: context-free bare name matching
- confidence: sure

## A callable interface's signature comment replaces its overview
- where: site/src/api/entries.ts:222 (entry)
- scenario: Signal has an interface summary explaining its range and when the input flag is set, plus a call signature comment explaining which voice supplies setting.state. The entry picks the call signature's comment and drops the interface summary, leaving the input field unexplained. RoleFold and LayerFold likewise have distinct declaration and call summaries.
- evidence: read
- severity: medium
- fix: site/src/api/entries.ts, site/src/components/ApiEntry.astro
- size: function
- cause: call signature docs have no separate rendering path
- confidence: likely

## Files read
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 6 -->
