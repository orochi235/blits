## Optional methods become required in printed inline object types
- where: site/src/api/print.ts:180 (object)
- scenario: Print an inline object with a documented optional hook such as `{ filter?(value: number): boolean }`. The method branch drops the computed `?` and displays `{ filter(value: number): boolean }`, telling readers they must supply the hook.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts
- size: line
- cause: method branch discards optional marker
- confidence: sure

## A defaulted parameter before a required parameter is printed as omittable
- where: site/src/api/print.ts:201 (param)
- scenario: Document a TypeScript signature declared as `f(a = 1, b: string)`. Callers must preserve the first argument slot with `undefined` to get the default. The reference prints `f(a?: number, b: string)`, which is invalid TypeScript and marks the slot as omittable. The parameter table repeats the same marker for a documented `a`.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: function
- cause: defaults treated as trailing optional parameters
- confidence: sure

## Inline parameter fields reuse member anchors across different parameters
- where: site/src/api/entries.ts:122 (paramsOf)
- scenario: Document a function with inline object parameters `from: { x: number }` and `to: { x: number }`. The parameter table labels both fields correctly but carries the same key `x` for both. Rows.astro emits only the first `api-<function>.x` anchor and uses that same self anchor for both rows, so the second field cannot be addressed independently.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: line
- cause: field name is qualified but anchor key stays bare
- confidence: sure

## The reference drops the explanation for the numeric vec overload
- where: site/src/api/entries.ts:177 (entry)
- scenario: Open the reference for `vec(3, sum())`. Both declarations appear, but only the comment on the tuple-of-channels overload is displayed. The separate comment on the numeric overload in src/engine/fold/vec/vec.ts explains what the axes do and gives this example, and none of it reaches the page. The same first-signature choice gives overload deprecation entry-wide scope.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: design
- cause: one comment and deprecation state per overloaded entry
- confidence: sure

## Inline code for a chained call can link to its first call
- where: site/src/api/links.ts:51 (resolve)
- scenario: Spell the debugging guide's `m.project(time).assess(subject)` example as `mix.project(time).assess(subject)` using the documented instance spelling. The greedy argument removal turns the expression into `mix.project` and wraps the whole span in a link to `Mix.project`. The resolver's documented convention requires an explicit link for expressions beyond a single named call.
- evidence: read
- severity: low
- fix: site/src/api/links.ts
- size: function
- cause: argument stripping swallows the member access and second call
- confidence: sure

## Markdown links to same-directory files can fail the site build
- where: site/src/api/prose.ts:5 (linkExports)
- scenario: An author adds a standard relative link such as `[sample](sample.json)` or uses that destination in a link definition. The destination matches the export/member pattern, so the build throws that `sample.json` names no export or member instead of preserving the file link.
- evidence: read
- severity: low
- fix: site/src/api/prose.ts
- size: design
- cause: dotted API names and ordinary relative file paths use the same syntax
- confidence: sure

## TypeDoc links selecting an overload have no anchor
- where: site/src/api/links.ts:90 (hrefForLink)
- scenario: An API author uses TypeDoc's overload selector in a link such as `{@link vec:2}` to point at the numeric overload. When TypeDoc resolves the link to the overload's signature reflection, its numeric target reaches hrefForLink, which throws because the map contains the function declaration id only. The overload is rendered under the function and could at least link to that entry.
- evidence: read
- severity: low
- fix: site/src/api/links.ts, site/src/api/schema.ts
- size: function
- cause: reflection lookup omits signature ids
- confidence: likely

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 7 findings, files read: 6 -->
