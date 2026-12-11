## Arc part types allow a spread-in freeze that the arc overwrites
- where: src/types/arc.ts:9 (ArcVoice)
- scenario: Build a reusable voice with a patch and `freeze: 'after' as const`, then use it as `mix.arc({ active: { ...voice } })`. The spread typechecks and `cueArc` silently switches it to `freeze: 'both'`. The reserved field should be rejected by the part type, including through spreads.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Omit removes reserved keys without forbidding them structurally
- confidence: sure

## ArcSpec inherits instructions for cueing backward even though arcs refuse it
- where: src/types/arc.ts:47 (ArcSpec)
- scenario: Cue an arc with a finite active part, `rate: -1` and `seek: 100`, following the inherited OwnerSpec rate and seek descriptions. The call throws before it cues the arc. ArcSpec should document that its initial rate must be nonnegative and that reversal is available through the handle after cueing.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited owner rate documentation omits the arc restriction
- confidence: sure

## A named layered show cue's generated end is absent from its outline
- where: src/types/outline.ts:65 (OutlineVoice.anchor)
- scenario: Play a named two-layer cue and a second cue anchored after it, then draw the graph from `mix.describe()`. The named cue ends after both layers, but `copyPlacement` strips the generated end and the public outline supplies no layer associations to recover it. The field promises where the voice is placed, including its anchored end.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: design
- cause: generated layer queries are removed without a serializable representation
- confidence: sure

## Placement accepts both edges of a mutually exclusive pair
- where: src/types/place.ts:128 (Placement)
- scenario: Add an explicit `start: 0` to a reused placement with `in: 100` via a spread, or add `end: 500` to one with `out: 450`. Both typecheck, then `checkPlacement` throws on cue. The two exclusive pairs should be enforced in the declared input type.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: independent optional fields represent combinations the engine refuses
- confidence: sure

## Booker.cancel can retract a booking the outside clock has already played
- where: src/types/place.ts:249 (Booker.cancel)
- scenario: Sync at host and audio time 0 with enough lookahead to book a hit at 100 ms. Let audio play through 100 ms, then cancel the booker from a UI action at 120 ms before the next mix sync. `Book.cancel` compares the hit to the last host sync, so it calls the hit's cancellation even though the booking is no longer ahead. The API promises to cancel bookings still ahead.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: teardown classifies future bookings using stale sync time
- confidence: sure

## KindCue types allow end combinations that play rejects
- where: src/types/show.ts:56 (KindCue)
- scenario: Extend an existing `{ kind: 'draw', length: 400 }` cue with `end: 700`, or change an end-anchored cue to `freeze: 'after'`. Both values typecheck and `play` rejects the entire show. The mutually exclusive cue forms can be expressed in its type.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: independent optional fields encode incompatible scheduling modes
- confidence: sure

## ArcCue permits a cue with no playable part
- where: src/types/show.ts:108 (ArcCue)
- scenario: Keep a named arc's hold and blend while conditionally omitting its only piece, leaving `{ name: 'intro', hold: 500 }`, or supply an empty array as its only part. Both values typecheck as cues, then `play` refuses the show because every part is missing or empty. The type can require at least one nonempty part.
- evidence: read
- severity: low
- fix:
- size: design
- cause: all part fields are optional and accept empty arrays
- confidence: sure

## Cue ease documentation does not describe the no-phase path
- where: src/types/show.ts:78 (KindCue.ease)
- scenario: Apply `ease: 'ease-in'` to a kind returning an endless function patch with no remap window. The public type says this requires a finite positive duration or explicit window, but `eased` plays the voice and silently skips the curve. The runtime test explicitly expects playback at phase zero, so the cue and piece docs should describe this behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the remap requirements are documented as cue requirements
- confidence: sure

## A kind can supply an undeclared arc duration through its return value
- where: src/types/show.ts:147 (KindVoice)
- scenario: Return a reusable voice object with a 100 ms patch and `duration: 500` from a kind, then use the kind both in a regular cue and as an arc's active piece with no `length`. Structural typing accepts it. The regular cue ignores `duration`, but `playArc` forwards it and extends the arc hold to 500 ms. The type should reserve duration for the piece's length setting.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: KindVoice omits duration without forbidding it
- confidence: sure

## KindInput.length can describe a deadline even when the cue plays past it
- where: src/types/show.ts:162 (KindInput.length)
- scenario: A kind gets `length: 400` for a cue with `length: 400, freeze: 'after'`. A factory using the field as the cue's actual lifetime can tear down its work at 400 ms even though `playKind` sets no end and the frozen pose stays. Conversely, a shorter patch without a freeze can finish before the reported length. The field describes the length derived from the show for the factory, which can differ from playback lifetime.
- evidence: read
- severity: low
- fix:
- size: line
- cause: factory timing input is documented as actual cue lifetime
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 10 findings, files read: 4 -->
