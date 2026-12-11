## A kind cue can declare two incompatible end controls
- where: src/types/show.ts:72 (KindCue)
- scenario: A caller adds `length: 400` to a cue that already has `end: 800`, or adds `freeze: 'after'` to a cue with an explicit end. Both edits typecheck and playing the show throws. The cue type should express the same combinations the scheduler supports.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: design
- cause: mutually exclusive timing fields are independently optional
- confidence: sure

## Cue ease documentation rules out an endless patch that play accepts
- where: src/types/show.ts:78 (KindCue)
- scenario: Give a kind cue `ease: 'ease-in'` and return a function patch of duration `Infinity` with no remap window. The declared comment says this requires a positive finite duration or a window. The existing endless-patch show test demonstrates that the cue plays at phase zero, with ease ignored. The comment should describe that behavior, including where the Piece documentation refers to it.
- evidence: read
- severity: low
- fix: src/types/show.ts
- size: line
- cause: missing phase-zero exception in the ease contract
- confidence: sure

## Optional cue fields set to undefined can make a show fail before playback
- where: src/types/show.ts:56 (KindCue), src/types/show.ts:108 (ArcCue)
- scenario: A cue builder returns a typed `{ kind: 'pulse', enter: undefined }` after spreading a template. The optional `never` field permits this under the repository's TypeScript configuration. `play` selects the kind branch and rejects the own key `enter`, while serializing and parsing the same show drops that key and makes it playable. Explicitly undefined variant fields should have the same effect as absent ones.
- evidence: read
- severity: low
- fix: src/show.ts
- size: function
- cause: key validation checks presence while optional variant fields accept undefined
- confidence: sure

## Arc spec inherits a promise that it can be cued backward
- where: src/types/arc.ts:47 (ArcSpec)
- scenario: Set `rate: -1` on an arc to open it in reverse using the inherited OwnerSpec.rate contract. That contract describes negative initial rates and only exempts spans, but cueArc rejects this arc before creating it. The arc rate declaration should say initial reverse playback is refused.
- evidence: read
- severity: low
- fix: src/types/arc.ts
- size: line
- cause: the inherited rate documentation omits the arc's cue-time restriction
- confidence: sure

## An arc promises a pre-start blend frame for motion parts that cannot show one
- where: src/types/arc.ts:5 (ArcVoice), src/types/arc.ts:69 (ArcSpec.blend)
- scenario: Blend a 100 ms enter patch into an active spring with a 40 ms blend. At arc time 90 ms the crossfade reduces the enter to 75%, but the active spring is still pending and contributes nothing. cueArc sets `freeze: 'both'`, which the Voice constructor discards for motions, so the incoming part cannot hold its first frame during the promised first half of the blend.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts, src/engine/marks/arcs.ts, src/engine/voice/voice.ts
- size: design
- cause: arc blending relies on a pre-start freeze ignored by motions
- confidence: sure

## Placement allows competing anchors for the same boundary
- where: src/types/place.ts:128 (Placement)
- scenario: A caller merges `{ start: 0 }` with `{ in: 100 }` while switching to a fully-in anchor and passes it to `mix.cue`. The merged value satisfies Placement, then checkPlacement throws. The same happens when adding `end` to an existing `out`. The declared type should encode the documented one-field-per-boundary rule.
- evidence: read
- severity: low
- fix: src/types/place.ts, src/show.ts
- size: design
- cause: each boundary's two alternatives are independently optional
- confidence: sure

## An arc part's default length ignores the playback rate of its voices
- where: src/types/arc.ts:25 (ArcVoice.duration), src/types/arc.ts:33 (ArcPart)
- scenario: Give an arc a 200 ms enter patch with `rate: 0.5` and a separate active part, leaving the enter duration unspecified. The enter is still halfway through its first pass when the arc switches to active at 200 ms. The arc contract describes a part lasting as long as its longest voice in arc-clock milliseconds, which puts that boundary at 400 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts
- size: function
- cause: part length is computed in voice time without converting to the arc clock
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 7 findings, files read: 4 -->
