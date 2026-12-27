## The lean entry point still pulls the lane implementation into bundles
- where: src/lean.ts:1 (lean.create)
- scenario: Bundle the README's named imports `kit, mix, patch, sum` directly from `dist/lean.js` in Rollup with default module side-effect handling and no package-metadata plugin. Its `mix` calls `made` from the same module that imports `Lanes`. The lane module installs methods on `Lanes.prototype` in a top-level loop, so the bundler retains the lane implementation even when the stock mixer export is unused. The lean bundle is documented to leave the lane code out.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: lean and stock constructors share a module with an eager lane import
- confidence: sure

## Show placements lose private metadata across installed copies of blits
- where: src/show.ts:231 (playKind)
- scenario: An animation package uses its own installed copy of `@msb235/blits/show` on the host application's mix. Give a named cue two 200 ms layers and a 100 ms fade-in. The show writes its copy's `cueLayer` symbol into specs and queries. The mix reads a different symbol and can use the synthetic voice's zero fade-in instead of the layers' fade-in for an anchor to intro's `in` mark. Similarly, for a single cue with an anchored start and a fixed length, the host mix misses the foreign `END_LENGTH` symbol and keeps following the shifted end anchor after the cue has started. Moving the target can then cut the cue short.
- evidence: read
- severity: medium
- fix: src/engine/time/cue-layer.ts, src/engine/time/place.ts
- size: line
- cause: private protocol field keyed by a module-local symbol
- confidence: sure

## A reusable arc factory typechecks for a kind cue that rejects its duration
- where: src/show.ts:103 (voicesOf)
- scenario: Reuse the staggered factory pattern from test/values/motion/show.test.ts, returning a 100 ms patch with `stagger: () => 50` and `duration: 150`. A host switches from an arc's `active: { kind: 'move' }` to an ordinary `{ kind: 'move', length: 150 }` cue. Both calls typecheck with the same factory, but the ordinary cue throws even though its cue gives the requested length. The API types should require the factory to omit duration when used as an ordinary kind.
- evidence: read
- severity: medium
- fix: src/types/show.ts
- size: design
- cause: ordinary and arc factories share the arc duration output type
- confidence: sure

## Kind cue types admit mutually exclusive scheduling fields
- where: src/show.ts:177 (check)
- scenario: A typed editor starts with a kind cue that has `length: 200` and spreads it into a new cue with `end: 300`. Another edit adds an end to a cue with `freeze: 'after'`. Both results typecheck as `Show`, but `play` refuses both. The cue type should surface those invalid edit results before playback.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: cue scheduling alternatives declared as independent optional fields
- confidence: sure

## A show's score applies to the owner alone, leaving its cues invisible to score anchors
- where: src/show.ts:231 (playKind), src/show.ts:281 (playArc)
- scenario: Call `play(m, show, kinds, { score: 'main' })` for a show with a cue named `intro`, then cue a voice with `{ start: { after: { score: 'main', name: 'intro' } } }` as its placement. The show owner has the score, but the intro voice, its layered boundary if any, and the arc owner for an arc cue are created without it. The anchor cannot find intro on main, although the Kind contract says the cues share the owner's score.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: show score never forwarded to cue specs
- confidence: sure

## A throwing reduced-motion callback can prevent a failed show from removing its cues
- where: src/show.ts:343 (play)
- scenario: Sync a stock mix and play a show whose first kind cues a long-running voice at 0. In the second factory, invalidate a host resource used by the mix's configured `reduce` callback and throw. During rollback, `owner.fade({ over: 0 })` still calls `fadeMsFor`, which reads `mix.reduced` and calls the now-failing host callback again. The cleanup throws before retiring the owner, masks the factory's error, and leaves the first voice playing after the host resource recovers.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: rollback uses a normal fade path that can ask the host again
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

<!-- done: 6 findings, files read: 9 -->
