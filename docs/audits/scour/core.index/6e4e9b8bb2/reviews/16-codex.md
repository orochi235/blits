## A layered show cue loses its boundary when play and the mix come from different copies of blits
- where: src/show.ts:236 (playKind)
- scenario: A library loads its own copy of the show entry and plays a named two-layer cue into the host's mix from another installation of the same release. The layer queries and specs carry the show copy's private symbol key. The host copy cannot recognize those queries as layer selectors or aggregate their marks, so an anchor after the named cue does not reliably wait for its longest layer as it does when both imports come from one copy.
- evidence: read
- severity: medium
- fix: src/engine/time/cue-layer.ts
- size: line
- cause: copy-local symbol for show-to-engine metadata
- confidence: sure

## An anchored cue can change length after starting when play and the mix come from different copies
- where: src/show.ts:219 (playKind)
- scenario: Repeat the running-cue case in test/values/motion/show.test.ts with play loaded from a different installation of the same release as the mix. Cue B starts at 500 ms from A's end minus 500 ms and should keep its 600 ms length. At 550 ms the caller fades A over 50 ms. B's start is already fixed, but the host mix cannot read the other copy's private length key and continues resolving the shifted end anchor. B's end moves from 1100 to 700 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: line
- cause: copy-local symbol for derived placement length
- confidence: sure

## The show guide describes layered cue anchors as following only the first layer
- where: src/show.ts:252 (playKind)
- scenario: Use the guide's named layered cue pattern with a 100 ms first layer and a 500 ms second layer. The guide says only the first layer carries the name and anchors see that voice. The code names a separate boundary instead, so a following cue with start after that name starts at 500 ms rather than the 100 ms the guide leads readers to expect.
- evidence: read
- severity: low
- fix: docs/show.md
- size: line
- cause: guide predates the aggregate cue boundary
- confidence: sure

## A kind voice's duration type accepts a field that a standalone kind cue rejects
- where: src/show.ts:102 (voicesOf)
- scenario: A factory typed as Kind returns a voice with duration 100 to time an arc piece whose patch runs for 200 ms. The caller later references that same registered kind in a standalone cue with length 100. Both the factory and cue typecheck, but play throws as it builds the standalone cue. The factory's declared input and result types do not distinguish the contexts in which this result can be used.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: one factory result type for arc pieces and standalone cues
- confidence: sure

## Files read

src/gpu.ts
src/index.ts
src/lean.ts
src/nest.ts
src/refuse.ts
src/shared.ts
src/show.ts
src/types.ts
src/warn.ts

<!-- done: 4 findings, files read: 9 -->
