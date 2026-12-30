## Cycle check rejects a cue whose scheduled out can unblock its start
- where: src/engine/time/check.ts:103 (checkPlacement)
- scenario: Cue A with `anchor.start: { after: 'B' }`, then cue B with `anchor: { start: { with: 'A' }, out: 500 }` and zero fade-out. The checker follows B.start → A.start → B.out → B.start and refuses B. B's scheduled out can be read while B is unplaced, so A can start at 500 and supply B's start.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: unconditional out-to-start dependency
- confidence: sure

## A past match hides a cycle under the next resolver
- where: src/engine/time/check.ts:160 (checkPlacement)
- scenario: Start a long-running voice tagged `beat` at 0 and sync at 100. Cue A, also tagged `beat`, with `anchor.start: { with: 'B' }`. Cue B with `anchor.start: { with: { tag: 'beat', resolver: 'next' } }`. The checker treats the playing voice as an independent candidate, but its start is already past and next only has A's unresolved start. Both cues stay pending. The same cycle without the already-playing voice is refused.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: cycle check ignores the next time cutoff
- confidence: sure

## A future out or end anchor fires at the owner's pause point
- where: src/engine/time/place.ts:202 (outNext)
- scenario: Keep a child playing under an owner paused at mix time 100. Anchor the child's out to an explicit-score announcement at 500 while the mix itself keeps running. Both times read the same on the owner's clock. The resolver supplies a mix-time floor of 500, but the out path discards it and maps the local time back to 100. The child begins fading hundreds of milliseconds early. An end anchor with a zero-length fade has the same problem.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: out placement discards the absolute time of a collapsed clock reading
- confidence: sure

## A join forgets a future start's time floor when its source mix drops
- where: src/engine/time/resolve.ts:156 (member)
- scenario: Pause an owner at mix time 100 and anchor a child's start with `all` to a scored announcement at 500 from another mix on the transport. Once the join has read it, drop the announcing mix before 500. The mark stops matching. The join recovers the recorded owner-local time without its floor of 500, so the child can start as soon as placement runs again. A lone anchor keeps both parts of its last placement when its source drops.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/census.ts
- size: design
- cause: join history records only the local component of an answer
- confidence: sure

## Reusing and editing a query can change a cue or leave its old result cached
- where: src/engine/time/anchor.ts:65 (readAnchor)
- scenario: Reuse a mutable `Query` whose name is initially `intro` in a pending cue, then set its name to `verse` to create another cue. The first cue retains the same object. On an unscored mix it starts following verse at its next read. On a scored mix it can keep the cached intro pick until that score changes, at which point it too starts following verse. The first cue should retain the name it received.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cue retains the host's mutable query by reference
- confidence: sure

## Naming the score stops a sibling's pre-opening start from anchoring another sibling
- where: src/engine/time/resolve.ts:126 (answer)
- scenario: Cue an owner for host time 500, then cue its child A on score `scene` with owner-local start −50. Anchor another child to `{ with: { score: 'scene', name: 'A' } }`. A's mark projects to 450 and is recognized as a sibling's, but the explicit score makes the resolver return undefined. Omitting the score when the two children share it correctly places the child at −50. The documented extended clock for a sibling's start should apply in both cases.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: query scope is used in place of the selected voice's sibling status
- confidence: sure

## A paused span can start a child before its earliest announcement
- where: src/engine/time/resolve.ts:51 (resolve)
- scenario: Pause a span at mix time 100 and cue a child with `earliest: { with: { score: 'scene', name: 'go' } }` for an announcement at 500. With room for the child and no preceding child to delay it, the fit sees the same local reading as now and can start the child in the cue frame. The absolute mix-time floor of 500 is computed and then discarded. The child should remain pending until at least 500.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: design
- cause: span floor resolution exposes only the owner-local time
- confidence: sure

## An owner and its child can deadlock through the owner's unopened clock
- where: src/engine/time/check.ts:99 (checkPlacement)
- scenario: Cue an owner with `anchor.start: { with: { score: 'scene', name: 'child' } }`. Then cue that owner's child on score `scene` with `anchor.start: 0`. The checker accepts the numeric local start as independent of the owner, but the child's start cannot be dated on the mix clock until the owner has a start. The owner's only start source is that same child, so neither starts. The cue that closes the dependency should be refused.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: dependency graph omits the owner's clock when dating a child's mark
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/check.ts
src/engine/time/now.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 8 findings, files read: 5 -->
