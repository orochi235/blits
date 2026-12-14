## Overload parameter tables can assign one overload's type and explanation to another
- where: site/src/api/entries.ts:110 (params)
- scenario: Two documented overloads both accept `opts?` with different types or descriptions. Both signatures are shown, but the table displays only the first `opts?` row, even when the later overload's documentation is displayed separately. A reader of the second overload gets the wrong table type and loses its parameter explanation.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: design
- cause: parameter rows deduplicated by display name across overloads
- confidence: sure

## Bare relative Markdown links can fail the site build
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: A page author writes `[README](README.md)` or a reference definition with that destination. The regexp classifies the ordinary relative file path as an export member, and lookup throws instead of preserving the link. Prefixing the same path with `./` changes the decision.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: relative paths and export-member targets share the same syntax
- confidence: sure

## PatchState prints its optional state method as required
- where: site/src/api/print.ts:186 (object)
- scenario: A stateless patch uses `PatchState<I, void>` and omits `state`, as permitted by the optional method in the true branch of the conditional in `src/types/patch.ts`. The reference drops the optional flag when printing a method inside an object type, so both branches show `{ state(subject: I): S }`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the method branch ignores the optional flag
- confidence: sure

## Explicit links to LAYER properties fail reference lookup
- where: site/src/api/links.ts:56 (member)
- scenario: A site author writes an explicit Markdown API link to `LAYER.add`, a public property of the exported constant from `src/engine/fold/roles/layerfold.ts`. The entry prints `add` in its signature, but the lookup sees only class and interface member rows, so the Markdown plugin throws and stops the build instead of linking to the property or its containing entry.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts
- size: design
- cause: linkable members come only from class and interface rows
- confidence: sure

## Wrapping a signature adds an invalid trailing comma after a rest parameter
- where: site/src/api/print.ts:217 (head)
- scenario: A documented function with the valid declaration `function dispatch(eventName: string, ...listeners: readonly (() => void)[]): void` exceeds the width threshold. The formatter prints a comma after `listeners` before the closing parenthesis, which TypeScript rejects on a rest parameter.
- evidence: read
- severity: low
- fix:
- size: line
- cause: multiline parameter lists always end with a comma
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
