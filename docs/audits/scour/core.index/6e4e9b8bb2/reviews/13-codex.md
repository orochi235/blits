## A named kind cue discards its only layer's distinct name
- where: src/show.ts:239 (playKind)
- scenario: A kind returns one voice named "fill" for the cue "intro", and a second cue starts with { with: "fill" }. With no cue named "fill", that layer name should still answer per docs/decisions.md, but playKind overwrites it and the second cue waits for an anchor that cannot resolve. Returning two layers preserves the distinct name.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: design
- cause: a single name slot serves the cue and its layer
- confidence: sure

## An arc part keeps a voice name reserved by another show cue
- where: src/show.ts:277 (playArc)
- scenario: A show has a cue named "intro", and an arc's enter kind also returns a voice named "intro". The arc path forwards the part's name to mix.arc, which retains it on the child, so mix.marks can list two "intro" starts. The show's naming rule reserves "intro" for the cue, as playKind does for the same factory result.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: arc voices bypass reserved-name filtering
- confidence: sure

## The play API documents one kind call per cue when arcs call it per piece
- where: src/show.ts:299 (play)
- scenario: A show has one arc with an enter piece and an active piece that both use a factory handing out sequence numbers. Playing it consumes two numbers because playArc invokes the factory per piece, though play's API comment promises one call per cue.
- evidence: read
- severity: low
- fix: docs/show.md
- size: line
- cause: the callback contract omits arc pieces
- confidence: sure

## The kind registry accepts arc-only factories for ordinary cues
- where: src/show.ts:309 (play)
- scenario: Reuse the staggered "move" factory from test/values/motion/show.test.ts, which returns a voice with duration: 150, in a top-level { kind: "move", length: 150 } cue. The same registered factory and new cue typecheck together, but voicesOf throws even though the cue already supplies its own length. The registry and cue types should express which kinds can return arc-only duration overrides.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: one kind result type serves arc pieces and ordinary cues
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
