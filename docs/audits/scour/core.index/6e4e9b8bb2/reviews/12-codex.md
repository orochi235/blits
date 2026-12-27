## A kind accepted by play's types can throw because it returns a duration
- where: src/show.ts:103 (voicesOf)
- scenario: Reuse a factory that returns `{ patch, duration: 250 }` to size its part in an arc. Pass that same typed factory to a show with a plain kind cue. The call typechecks and then throws. The API should distinguish factories allowed to return arc durations from those usable by plain cues.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: one factory return type for two cue contracts
- confidence: sure

## Arc factories can give a part a name reserved for a cue
- where: src/show.ts:274 (playArc)
- scenario: Play an arc cue named `title` whose active kind returns a voice also named `title`. The arc owner and its active voice both retain that name and appear under it in `mix.marks()`. CueBase promises that a cue's name is stripped from voices the kinds make, and the plain kind cue path already strips it.
- evidence: read
- severity: low
- fix: src/show.ts
- size: function
- cause: cue names are reserved only on the plain kind cue path
- confidence: sure

## A layered cue loses its aggregate marks across copies of blits
- where: src/show.ts:236 (playKind)
- scenario: A library bundles blits and calls its own `play` on the host's mix from another copy of the same release. Cue a named pair of layers with a 100 ms fade-in and a following cue anchored to their `in` mark. The host engine cannot recognize the library copy's private layer symbol, so it reads the boundary voice's own zero-fade `in` instead of waiting for the layers' fade-in.
- evidence: read
- severity: medium
- fix: src/engine/time/cue-layer.ts
- size: line
- cause: module-local metadata key on a spec passed between package copies
- confidence: sure

## KindCue types allow two incompatible ways to schedule its end
- where: src/show.ts:177 (check)
- scenario: Spread a reusable cue with `length: 500` into a show entry and add `end: { after: 'intro' }`. The resulting cue is accepted as `KindCue` but playing it throws. The cue type should make the documented alternatives mutually exclusive. It likewise accepts an `end` combined with explicit `freeze: 'after'` or `'both'`, which the same check refuses.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: independently optional fields for mutually exclusive end modes
- confidence: sure

## An anchored cue's fixed length can change across copies of blits
- where: src/show.ts:219 (playKind)
- scenario: Use one copy's `play` with another copy's mix of the same release. Give a cue `start: { after: 'intro', by: -100 }` and `length: 200`, and use a patch with a longer natural duration. Slow `intro` after the cue starts but before `intro` ends. The cue's end keeps following the now-later `intro` end even though its start is fixed. It should still finish 200 ms after its own start. The mix's `endLengthOf` cannot read the other copy's metadata symbol and falls back to resolving the shifted anchor.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: line
- cause: module-local key for fixed-length placement metadata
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
<!-- done: 5 findings, files read: 9 -->
