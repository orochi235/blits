## Inline parameter fields receive unqualified member anchors
- where: site/src/api/entries.ts:122 (paramsOf)
- scenario: Document a function taking two inline objects with a `name` field. The parameter table displays both qualified names, but both rows carry the key `name`. Rows.astro assigns only the first an anchor and gives both the same self context. Even a single inline field gets an `api-Function.name` anchor that the link resolver cannot address because it only indexes entry members.
- evidence: read
- severity: low
- fix:
- size: line
- cause: member keys copied into parameter rows
- confidence: sure

## Inherited member links depend on export order
- where: site/src/api/links.ts:22 (inherited member indexing)
- scenario: If TypeDoc points an inherited copy at its immediate base's copy, an export order of Derived, Intermediate, Base leaves Derived's member unresolved. At Derived's turn the intermediate id has no mapping, and the one-pass loop never revisits it after mapping Intermediate to Base. An explicit prose target then fails validation and an inline TypeDoc link to the skipped id throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: order-dependent single-pass lookup
- confidence: sure

## The reference drops documentation for the second vec overload
- where: site/src/api/entries.ts:178 (entry)
- scenario: The reference prints both declarations of `vec` but only includes the first overload's comment. A reader choosing `vec(3, sum())` loses its own explanation that the rule applies separately to each axis. Parameter rows cannot recover this text because it is in the second signature's summary.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: function
- cause: entry documentation selected from the first signature only
- confidence: sure

## Optional inline object methods print as required methods
- where: site/src/api/print.ts:180 (object)
- scenario: An exported options type with an inline object such as `{ stop?(): void }` allows callers to pass `{}`. Its printed signature shows `{ stop(): void }`, which requires the method. The printer computes the optional marker but uses it only on the property path.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: optional marker omitted from method signatures
- confidence: sure

## Wrapping a signature adds a forbidden comma after a rest parameter
- where: site/src/api/print.ts:215 (head)
- scenario: Print an exported declaration such as `function register(eventName: string, ...listeners: Array<(event: Event) => void>): void`. Its two parameters and declaration prefix exceed the width threshold, so the printer puts a comma after `listeners`. TypeScript rejects a trailing comma after a rest parameter, making the displayed signature invalid.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional trailing comma in the multiline formatter
- confidence: sure

## The Markdown plugin rejects ordinary relative file links
- where: site/src/api/prose.ts:14 (linkExports)
- scenario: Add a prose download link `[Example source](example.ts)` whose file is served beside the page. The destination matches the export-name regex, and generation throws because there is no export called `example`. A valid relative file target is treated as an unresolved API member.
- evidence: read
- severity: medium
- fix: site/README.md
- size: design
- cause: relative filenames and API member names share the same syntax
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 6 findings, files read: 6 -->
