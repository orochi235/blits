## The PatchState reference makes the optional state method look required
- where: site/src/api/print.ts:186 (object)
- scenario: The exported PatchState<I, S> in src/types/patch.ts:321 has an arm with state?(subject: I): S when S allows undefined. The reflection printer computes the optional marker but discards it for methods, so that arm displays state(subject: I): S just like the required arm.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: method rendering bypasses optional flag
- confidence: sure

## The Signal reference replaces the interface overview with a note about one argument
- where: site/src/api/entries.ts:222 (entry)
- scenario: The exported Signal interface in src/types/patch.ts:347 describes the 0-to-1 range, how a mix uses a signal, and what the input flag means. Its call signature has a separate comment about setting.state. When TypeDoc supplies both comments, entry takes the signature comment in preference to the interface comment and the only top-level prose is the setting note. Readers lose the interface contract.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callable interface uses function comment precedence
- confidence: sure

## Inline generic calls in prose have no API link
- where: site/src/api/links.ts:71 (resolve)
- scenario: The kit API comment in src/engine/fold/channels.ts:448 shows `kit<Pose>({ x: sum(), scale: mul() })`, and the glossary at site/src/pages/glossary.mdx:300 shows `mix<Dot, DotPose, { pointer: number }>(…)`. Removing the argument list leaves the type arguments attached to the name. The export lookup misses both documented calls even though it links the corresponding calls with inferred type arguments.
- evidence: read
- severity: low
- fix:
- size: function
- cause: call normalization leaves type arguments attached
- confidence: sure

## LAYER's mode names link to unrelated functions in its own reference
- where: site/src/api/entries.ts:228 (entry)
- scenario: The LAYER comment in src/engine/fold/roles/layerfold.ts:6 describes its mix and add modes using bare code spans. The const entry has no member rows, so owner-relative resolution falls through to the exported mix factory and the color add function. The README's explicit link syntax with LAYER.add also fails the build because that member has no anchor.
- evidence: read
- severity: low
- fix: site/src/api/links.ts
- size: design
- cause: constant object members are absent from owner-relative resolution
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 4 findings, files read: 6 -->
