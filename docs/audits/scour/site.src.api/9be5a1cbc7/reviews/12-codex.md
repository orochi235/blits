## The PatchState signature makes its optional state method required
- where: site/src/api/print.ts:186 (object)
- scenario: Open the reference for `PatchState<I, S>` from `src/types/patch.ts`. When `S` includes `undefined`, the real type accepts an object without `state`, but the displayed conditional has `state(subject: I): S` in both branches. The true branch should display `state?`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: method rendering drops the optional marker computed for object fields
- confidence: sure

## A callable interface's call comment replaces its declaration description
- where: site/src/api/entries.ts:222 (entry)
- scenario: Open `Signal` in the reference. Its interface comment explains the 0-to-1 weight, per-frame evaluation, and when `input` is set. Its call signature has its own comment about `setting`. The entry uses that call comment for the whole interface, hiding the declaration description. The declaration description should appear alongside the call-specific explanation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: function-signature comment precedence is applied to interface entries
- confidence: sure

## A generic call in the glossary loses its API link
- where: site/src/api/links.ts:71 (resolve)
- scenario: The Host entry in `site/src/pages/glossary.mdx` uses the inline call `mix<Dot, DotPose, { pointer: number }>(…)`. The argument list is stripped, but the type argument list remains, so the prose plugin emits plain code. The call names the same export as `mix(…)` and should link to `mix`'s entry.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the call-name parser handles value arguments only
- confidence: sure

## The reference drops the field documentation that the blending guide points to
- where: site/src/api/entries.ts:239 (entry)
- scenario: Follow the `deadline` link in `site/src/pages/blending.mdx` to `VoiceFade`. The union's object arms print only their types. The reference omits the `deadline` field comment and the distinction between what `over` means on a timed fade and when it is accepted on a rest fade. The destination should preserve the comments alongside the fields in the relevant arm.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts, site/src/components/ApiEntry.astro
- size: design
- cause: object fields in type aliases are emitted as signature tokens without documentation rows
- confidence: sure

## Relative filenames can be mistaken for API names and fail the site build
- where: site/src/api/prose.ts:5 (linkExports)
- scenario: A site author links from the root index with `[Not found page](404.html)` to the file the smoke test opens in `site/scripts/reference-checks.mjs`. The same-directory filename matches the API target pattern and the missing export causes a build error. An ordinary relative file destination should pass through as a URL.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the named-link pattern also accepts relative filenames
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
