## A nested span's budget priority and its priority as a child overwrite each other
- where: apps/playground/src/blits/cueGroups.ts:177 (cueAll)
- scenario: Give an inner span a required budget and weak placement priority under an outer span. The shared spec's priority is overwritten with weak before m.span runs, so the inner fit also treats its own budget as weak. Conversely, leaving the child hint unset passes its budget priority through as its outer claim instead of the default weak child claim.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: one spec property serves two independently editable priorities
- confidence: sure

## Wiring an announcement can select a different announcement or a voice
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Announce beat twice on one score, then wire the first beat node to a voice's start. Both nodes write the same name query, so the default last resolver selects the second announcement. A matching sibling voice also outranks the announcement under last, so even a single beat node may place its target at the sibling's start.
- evidence: read
- severity: medium
- size: function
- cause: a concrete mark node is reduced to an unchecked name query
- confidence: sure

## A host mark cannot be wired to a voice of the same name on another score
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Announce beat on the Music score and drag it to the start of a voice named beat on the Visuals score. The drag silently returns null before constructing the valid explicit-score query. The name match cannot make the Visuals voice answer a query for Music.
- evidence: read
- severity: medium
- size: line
- cause: self-target guard compares names before distinguishing a host mark and its score
- confidence: sure

## The timing diagram waits for every latest candidate after the mix has already answered
- where: apps/playground/src/blits/timingLive.ts:115 (lit / picked)
- scenario: A latest query waits for the end of a tagged finite voice and a tagged voice that is still pending on another cue. Once the finite voice ends, the mix can use its known time and start the asker, since Pick.answer returns a known pick even while another candidate is open. The latest query node still shows its outgoing leg unmet wherever it feeds a join.
- evidence: read
- severity: medium
- size: function
- cause: diagram requires all candidate times while the resolver uses the maximum known time
- confidence: sure

## A next-query connection can go dark when the placement it drove starts
- where: apps/playground/src/blits/timingLive.ts:125 (lit / picked)
- scenario: Announce a tagged beat at 1000 ms and make a voice's start an all join containing a next query for that tag with by: 200. The mix can use the beat to start the voice at 1200 ms. At 1200 ms the query leg into the join goes dark because it now uses the resulting start as the query cutoff and rejects the 1000 ms beat that placed it.
- evidence: read
- severity: medium
- size: function
- cause: the resulting start is substituted for the query's evaluation time
- confidence: sure

## An any join lights up before an unresolved pre-roll branch can be ruled out
- where: apps/playground/src/blits/timingLive.ts:102 (lit / timeAt)
- scenario: In a nested join, race a beat at 1000 ms against an unresolved voice start with by: -500. At 1100 ms the diagram marks the inner any's outgoing leg met using 1000 ms. The mix still withholds that result because the unknown branch could answer at 600 ms and win the race.
- evidence: read
- severity: medium
- size: function
- cause: the diagram ignores unresolved branches' lead when evaluating any
- confidence: sure

## Wiring rejects a dependency whose any branch can break the apparent cycle
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: Let A start with either B's start or an announced beat. Drag A's start to B's start. The wire is discarded because the checker treats A's optional branch as a mandatory wait on B. Blits can place A from the beat and then place B from A, and its placement check accepts an any with an independent branch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle detection flattens any into unconditional dependencies
- confidence: sure

## Code fit diagnostics can be replaced by an unrelated voice's diagnostics
- where: apps/playground/src/blits/cueGroups.ts:39 (fitFaultKey)
- scenario: Import a composition with span id s, code fit step 0, and a voice whose id is s span.fit.0. Both IDs are legal and distinct. After the later row is recorded, the fit step and voice read the same fault counter, so one can hide the other's runtime errors or display them in the wrong field.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/app/FitSteps.tsx
- size: design
- cause: derived diagnostic keys share a string namespace with arbitrary imported IDs
- confidence: sure

## A user role can accidentally fold together with an unrelated blend
- where: apps/playground/src/blits/cueGroups.ts:221 (cueAll / cueMembers)
- scenario: Compile a composition with no announcements or groups, with a blend first in cue order and a separate voice whose role is blend:1. The full mix's generated role for the blend is also blend:1. Where their patches write the same channel, the separate voice folds as an alternative to the blend members, despite belonging to a different composition role.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/blits/cueBlend.ts
- size: function
- cause: editable role strings share the engine's generated blend role namespace
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/timingLive.ts
apps/playground/src/blits/wire.ts

<!-- done: 9 findings, files read: 7 -->
