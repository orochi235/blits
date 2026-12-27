## A kind cue accepts a factory duration in its type and then throws
- where: src/show.ts:103 (voicesOf)
- scenario: Reuse a factory returning a voice with duration: 300, as supported for staggered arc pieces, in a plain kind cue. The shared kind registry accepts this combination but play throws even if the cue supplies its own length. The types should distinguish the two uses if duration is arc-only.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: one factory return type covers both uses despite different allowed fields
- confidence: sure

## The show guide describes a layered cue's name as an alias for its first voice
- where: src/show.ts:249 (playKind)
- scenario: Following the layered naming rule in docs/show.md, anchor a cue after a named kind with 100 ms and 300 ms layers, in that order. The guide predicts 100 ms, but play gives the name to a boundary following all layers and the next cue starts at 300 ms. The guide should describe the last-layer boundary.
- evidence: read
- severity: low
- fix: docs/show.md
- size: line
- cause: guide predates layered cue boundaries
- confidence: sure

## A kind can typecheck with an empty layer list that aborts the show
- where: src/show.ts:97 (voicesOf)
- scenario: A layered kind filters its candidate effects by the cue parameters and returns the resulting array. A parameter combination that disables every effect yields an empty array, which the Kind return type accepts. Playing that cue throws and stops the whole show. If a kind must always produce a voice, the return type should require a nonempty list.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: the factory's array return type allows zero voices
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

<!-- done: 3 findings, files read: 9 -->
