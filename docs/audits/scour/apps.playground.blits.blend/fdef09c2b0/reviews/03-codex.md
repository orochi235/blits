## Enabling a blend can make the composition fail to reload
- where: apps/playground/src/blits/blend.ts:61 (follow)
- scenario: Give a 1,000 ms voice a custom mark at 800 ms and make it the lead of a blend with a 500 ms voice. Enabling the blend copies the mark to the shorter patch and saves an invalid composition. Reopening its share link fails because load checks each mark against its own patch period. The blend edit should reject the incompatible mark or require the author to resolve it before saving.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared marks copied without checking member periods
- confidence: sure

## A nested span silently loses one of its two priority settings
- where: apps/playground/src/blits/cueGroups.ts:163 (cueAll)
- scenario: Set a nested span's own fit priority to required and its priority as a child of the outer span to weak. The assignment of child hints replaces the nested span's fit priority as well. The nested span then resolves overflow as weak even though its panel still says required. The inner fit and the outer claim need to receive their respective priorities.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/types/voice.ts
- size: design
- cause: two priority controls share one spec property
- confidence: sure

## A fit step fault can overwrite another item's fault record
- where: apps/playground/src/blits/cueGroups.ts:173 (cueAll)
- scenario: Import a span with id `s` and a code fit step at index zero, plus a voice with id `s span.fit.0`. Both ids pass load. The voice and the fit step write to the same faults map entry, so one panel reads the other's faults depending on cue order. Both records should survive.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/compile.ts, apps/playground/src/app/FitSteps.tsx
- size: design
- cause: fit-step keys share the namespace of unrestricted item ids
- confidence: sure

## A voice cannot be wired to an announcement with its own name
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Drag an unscored announcement named `beat` to the start of a top-level voice also named `beat`. The drag is refused on the name comparison. Blits excludes the asking voice from resolution and accepts the same-name host announcement as an answer, so the drag should create the usable anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: name equality treated as self-reference even for an announcement
- confidence: sure

## Wiring rejects an anchor whose alternate branch breaks the dependency cycle
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: A's start waits on any of B's start and the start of independent voice C. Drag A's start to B's start. B can start through C, but the drag is refused because the cycle check treats either dependency under any as mandatory. The library's check requires every branch of any to wait on the requester before refusing the cue.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle check flattens alternative anchors into mandatory dependencies
- confidence: sure

## Blend cue order changes which voice answers a last-by-tag anchor
- where: apps/playground/src/blits/cueGroups.ts:224 (cueAll)
- scenario: Place A, B, C, and D in that score order. Blend A with C, give B and C the tag `lead`, and anchor D to the end of the last `lead`. Give B and C different patch durations. The score shows C last, but cueAll submits C with A before B, so the engine picks B and D starts at the wrong time.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts, apps/playground/src/blits/groups.ts, apps/playground/src/blits/timing.ts
- size: design
- cause: the score and resolver use different ordering for nonadjacent blend members
- confidence: sure

## Wiring an announced mark can place a voice at a different source
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Announce `beat` at 500 ms on score `song` and cue a different voice named `beat` at 100 ms on that score. Use the diagram to wire the announcement to a top-level voice on `song`. The generated name query also matches the other voice, which was cued after the announcement, so the default last resolver uses 100 ms. The drag should place the voice at the selected mark or refuse an ambiguous connection.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: announcement wiring uses a name query that also matches voices
- confidence: sure

## Wiring can miss a cycle through a plain owner's end
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: Put a child in a plain owner, give both the same explicit score, and give the child an end anchor querying another voice on that score by an explicit score query. Wire the owner's end to that other voice's start, with both at the top level. The owner needs the child to end, and the child needs the other voice to start. The diagram accepts the cycle because its check omits dependencies from a plain owner's end to its children; blits rejects the cue.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle check omits implicit owner-to-child end dependencies
- confidence: sure

## A large imported fit list can abort compilation
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Import a composition whose span has a generated list of 200,000 stock fit steps. The loader imposes no fit-step count limit. Spreading the compiled list into pipe exceeds browser function argument limits and throws outside cueAll's error handler, so the composition fails to build instead of reporting a field error or handling the list.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts, apps/playground/src/blits/cueGroups.ts
- size: function
- cause: unbounded fit list expanded into call arguments
- confidence: likely

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 9 findings, files read: 5 -->
