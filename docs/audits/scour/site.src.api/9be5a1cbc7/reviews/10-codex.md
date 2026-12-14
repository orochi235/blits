## The reference prints an optional PatchState method as required
- where: site/src/api/print.ts:186 (object)
- scenario: Open the reference for `PatchState<I, S>`. In the branch where `undefined extends S`, its source declares `{ state?(subject: I): S }`. The printer computes the optional marker but drops it on the method path, displaying `{ state(subject: I): S }` and telling authors of stateless patches that they must provide a state initializer.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: method branch ignores the optional flag
- confidence: sure

## Relative Markdown destinations that look like identifiers fail the site build
- where: site/src/api/prose.ts:14 (linkExports)
- scenario: A guide author writes `[sample](sample.json)` to link a sibling JSON asset, or uses `[sample]: sample.json` as a link definition. Both are ordinary relative paths, but the export-name regex accepts them and the resolver throws because there is no `sample` export. Relative file links in this form should pass through to the browser.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: destination syntax conflates relative paths with member names
- confidence: sure

## The Signal reference replaces its interface description with a call-signature note
- where: site/src/api/entries.ts:222 (entry)
- scenario: Open the `Signal` entry. Its interface comment explains its 0-to-1 result, its use as a voice weight, and what `input` means. Its call signature separately documents the `setting` argument. The entry takes only the call signature's comment, so the argument note appears as the type's description and the interface contract is lost.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: signature comments take precedence for every declaration kind
- confidence: sure

## Files read
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 6 -->
