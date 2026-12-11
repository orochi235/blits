## LayerMode renders its type queries as typeof unknown
- where: site/src/api/print.ts:82 (type)
- scenario: Open the LayerMode reference. Both occurrences of `typeof LAYER` in `(typeof LAYER)[keyof typeof LAYER]` become `typeof unknown`, so the displayed alias loses the object whose values define the modes. TypeDoc supplies the reference under `queryType`, but the printer reads `target`.
- evidence: read
- severity: medium
- fix: site/src/api/schema.ts
- size: line
- cause: wrong TypeDoc query field
- confidence: sure

## The Tween and ArcVoice reference drops inherited members with no source row
- where: site/src/api/entries.ts:239 (entry)
- scenario: Look up `read` on Tween or `target` on ArcVoice. TypeDoc includes the inherited member but reports an unresolved source such as `Omit.read` or `Omit.target` with target `-1`. The entry drops the member anyway, and link resolution cannot follow that target to a rendered row. The reference should keep the derived row when it has no source row to redirect readers to.
- evidence: read
- severity: medium
- fix: site/src/api/links.ts
- size: design
- cause: inherited rows suppressed before source resolution
- confidence: sure

## PatchState shows a required state factory in both branches
- where: site/src/api/print.ts:186 (object)
- scenario: Consult PatchState before writing a stateless `patch` with the default `S = void`. The reference prints `{ state(subject: I): S }` in the `undefined extends S` branch, even though src/types/patch.ts declares `state?` there and callers can omit it. The object printer preserves the optional flag on fields but drops it on methods.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: optional flag omitted for method signatures
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 6 -->
