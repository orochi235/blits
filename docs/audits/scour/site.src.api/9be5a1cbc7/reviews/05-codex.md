## The reference drops the documentation for the numeric vec overload
- where: site/src/api/entries.ts:177 (entry)
- scenario: A reader looking up `vec(3, sum())` sees both signatures, but only the prose for the array-of-channels form. The second overload in `src/engine/fold/vec/vec.ts` has its own explanation and 3D example, which never reach the entry.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: only the first signature supplies entry prose
- confidence: sure

## Inline parameter fields can claim the same anchor as a real member
- where: site/src/api/entries.ts:122 (paramsOf)
- scenario: A documented callable interface with a member `value` and a call parameter `options: { value: number }` gets both its member row and its `options.value` parameter row rendered with `id="api-Interface.value"`. Explicit links to the interface member land on the parameter row because ApiEntry renders that table first.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: parameter rows keep the bare member anchor key
- confidence: sure

## Inline object signatures turn optional methods into required methods
- where: site/src/api/print.ts:180 (object)
- scenario: A documented function taking an inline options type such as `{ copy?(v: number): number }` accepts `{}`, but its published signature shows `copy(v: number): number` as required. The printer reads the optional flag and then discards it on the method branch.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: method-name tokens omit the optional suffix
- confidence: sure

## Links through multiple inherited copies depend on export order
- where: site/src/api/links.ts:22 (inherited member indexing)
- scenario: If TypeDoc reports a member copied from an intermediate interface, and that intermediate copy is itself inherited, visiting the deepest interface first leaves its member unmapped. For a chain shaped like `Glide → Moving → Patch`, a `Glide.at` copy targeting `Moving.at` is skipped while only `Patch.at` is indexed. A named link then fails the build even though the member has a rendered source row. A later visit that maps `Moving.at` never revisits the skipped copy.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: single-pass lookup of inherited reflection ids
- confidence: sure

## The OffLane reference collapses its reason list into one paragraph
- where: site/src/api/entries.ts:53 (paragraphs)
- scenario: The `OffLane` doc in `src/types/outline.ts` lists the reasons one per Markdown bullet. The blank-line splitter keeps the entire list in one paragraph, and the renderer emits its single newlines as whitespace inside that paragraph. Readers see the reason labels and dash markers run together instead of a list.
- evidence: read
- severity: low
- fix: site/src/components/Doc.astro
- size: design
- cause: doc model preserves blank-line breaks only
- confidence: sure

## A chained call links as if it were only the first call
- where: site/src/api/links.ts:51 (resolve)
- scenario: The debugging guide uses `m.project(time).assess(subject)` to show how to ask for certainty. The greedy suffix match removes `(time).assess(subject)` and links the whole span to `Mix.project`, so the entry reached does not describe the `assess` call highlighted by the guide. The resolver should only strip the arguments of a single call when auto-linking by name.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: greedy call stripping also consumes chained expressions
- confidence: sure

## Exported interfaces lose their index signatures
- where: site/src/api/entries.ts:162 (calls)
- scenario: A categorized interface declaring `readonly [key: string]: number` produces an interface header with no index signature and no member row for it. TypeDoc provides the indexer in `indexSignatures`, and the printer already consumes that field for inline object types. Reference readers of the interface lose the type of an arbitrary key.
- evidence: read
- severity: low
- fix: site/src/api/print.ts
- size: function
- cause: interface entries read call signatures and children only
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 7 findings, files read: 6 -->
