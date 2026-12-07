## A fit step and an item can overwrite each other's runtime faults
- where: apps/playground/src/blits/cueGroups.ts:188 (cueAll)
- scenario: Load span id "intro" with a code fit at step 0 and an item id "intro span.fit.0", permitted by the loader. Both write the same key to the fault map. Depending on cue order, Fit Steps can display the item's runtime errors or the item's panel can display the fit step's errors.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/compile.ts, apps/playground/src/app/FitSteps.tsx
- size: design
- cause: fit step keys share the item ID namespace
- confidence: sure

## A nested span's parent-facing priority overwrites its own budget priority
- where: apps/playground/src/blits/cueGroups.ts:170 (cueAll)
- scenario: Set a nested span's budget priority to required and its priority as a child of the outer span to weak. The outer hint overwrites the required priority assembled by groupSpecOf. The engine's Fitting constructor then treats the inner budget as weak too, which changes how it handles over-budget children. With the child hint unset, the inner budget priority also leaks outward into the parent's fit.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: two independent settings share spec.priority
- confidence: sure

## Enabling a blend can turn a valid anchor into a self-wait and silence the blend
- where: apps/playground/src/blits/blend.ts:92 (setBlend)
- scenario: Give two sibling voices A and B the same role, with A first in cue order and anchored to start after B ends. Enable blending for that role. The edit copies A's anchor onto B, so B now waits on its own end. The engine refuses the blend before cueing either member. The blend edit should reject the incompatible placement before applying it.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: shared anchors are copied without checking the resulting blend dependencies
- confidence: sure

## Wiring a specific announcement can bind to a different announcement
- where: apps/playground/src/blits/wire.ts:115 (wired)
- scenario: Announce beat at 100 ms and again at 500 ms, and expose both nodes through separate first and last queries. Drag the 100 ms mark to a third voice's start. The wire throws away the selected occurrence and writes a name-only query with the default last resolver, so the voice starts at 500 ms. A drop should preserve the selected occurrence or be refused if it cannot be expressed.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts, apps/playground/src/blits/timingBuilder.ts
- size: function
- cause: the mark node's occurrence is discarded during conversion to an anchor
- confidence: sure

## An announcement wire can bind to a same-named voice
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Announce beat at 100 ms with tag hit and give a sibling voice the name beat and a later cue time. Expose the mark node with a tagged query. Drag that mark to a different sibling's start. The generated plain-name anchor uses blits' default last resolver, which picks the later-cued voice over the announcement. The edit should retain the announced source or refuse an ambiguous drop.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: mark wiring checks whether the announcement is audible but drops the query's discriminating filters
- confidence: sure

## A voice cannot be wired to a host announcement with its own name
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Announce beat at 100 ms, expose its mark node through another voice's tagged query, and drag it to the start of the voice also named beat. The wire refuses the edit solely because the names match. Blits excludes the asker from the candidates and permits its own name when an announcement answers, so this anchor can start the voice at 100 ms.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: self-wait guards treat a host announcement as the asker
- confidence: sure

## Wiring rejects a valid dependency with an independent any branch
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: Give A a start of any of B's start or an announced beat. In Both, wire B's start to A's start. The beat can start A and then B, but the wiring check flattens both branches and treats the cycle through B as mandatory. The engine's placement check accepts a join with an independent any branch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle detection loses any-join semantics
- confidence: sure

## Group and blend signal outputs bypass the ordinary voice weight check
- where: apps/playground/src/blits/cueGroups.ts:53 (groupSpecOf), apps/playground/src/blits/cueGroups.ts:217 (cueAll)
- scenario: Put `() => 1n` in a group's weight or a two-member blend's signal. Compilation succeeds and the callback returns normally, so no expression fault is recorded. The engine then throws while multiplying the BigInt by a numeric weight or stop count. The same callback on an ordinary voice records a field fault and falls back to zero.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts, apps/playground/src/blits/expr.ts
- size: function
- cause: direct signal compilation omits numeric return validation
- confidence: sure

## A wire cannot use an explicitly named score to reach another group
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Put voices A and B under different owners on score scene. Drag A's end to B's start. The edit rejects the drop because findsOnly checks siblings, although the supported anchor `{ after: { name: "A", score: "scene" } }` identifies A across owners.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: voice-source wiring only tries an implicit-score name query
- confidence: sure

## A large loaded fit pipeline can abort the entire composition compile
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Open a generated composition containing a span with, for example, 200,000 condense steps. The loader accepts the array with no length check. Spreading it into pipe exceeds browser argument limits, and the exception escapes cueAll because spec assembly runs before its cue try block. The composition should either reject the oversized pipeline at load or assemble it without spreading the array into arguments.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: an unbounded array becomes a function argument list
- confidence: sure

## Live timing lets an any join answer while an unknown branch can still win
- where: apps/playground/src/blits/timingLive.ts:102 (lit)
- scenario: Nest an any inside an all. Give the inner any a known answer at 1000 ms and an unresolved branch that answers 500 ms before another voice starts. At 1100 ms that branch could still answer before 1000 ms, so blits leaves the inner any unresolved. The timing graph lights the edge from the any into the outer join as met.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingBuilder.ts
- size: function
- cause: the diagram ignores the lead of unresolved branches
- confidence: sure

## Live timing keeps a latest query open when one candidate never reaches its mark
- where: apps/playground/src/blits/timingLive.ts:117 (lit)
- scenario: Query the latest peak from two tagged voices inside an all join. Both declare peak, but one runs backward and never reaches it. Blits takes the available peak on the forward voice. The incoming query-to-join edge remains unlit because the diagram requires a timestamp from every candidate that declares the mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the diagram requires all candidate times while blits picks the latest available time
- confidence: sure

## Live timing's next resolver reuses marks that are already behind the running asker
- where: apps/playground/src/blits/timingLive.ts:125 (lit)
- scenario: A voice starts at 0 and has an out anchor with an all join around a next query for a tagged beat, offset by +1000 ms. Announce matching beats at 100 ms and 500 ms. At 200 ms the voice is already playing and blits resolves next against the current mix time, so the 500 ms beat is next. The diagram resolves it against the asker's start and lights the query-to-join edge using the 100 ms beat.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the diagram uses the asker's start as the lower bound after it starts
- confidence: sure

## Live timing applies owner-clock anchor offsets on the host clock
- where: apps/playground/src/blits/timingLive.ts:98 (lit)
- scenario: Put a source and a target under an owner running at half speed. Give the target a nested join with a member that answers 200 ms after the source's start. If the source starts at host time 1000 ms, blits applies 200 ms of owner time and the member answers at host time 1400 ms. The diagram adds 200 to the host timestamp and lights the nested join's outgoing edge at 1200 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: offsets on an owner clock are added directly to host timestamps
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/timingLive.ts
apps/playground/src/blits/wire.ts

<!-- done: 14 findings, files read: 7 -->
