## A regular show kind can typecheck with a voice duration that always fails at playback
- where: src/types/show.ts:149 (KindVoice)
- scenario: Register a reusable kind that returns `{ patch, duration: 400 }` for an arc piece, then reference that same kind in a regular `{ kind: 'pulse' }` cue. The show, kind registry, and call all typecheck, but `play` throws when it receives the factory result. The factory return contract should expose whether it is returning a voice for a regular cue or an arc piece so the duration can be provided only to the latter.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: one factory return type covers two incompatible cue contracts
- confidence: sure

## Ticker detaches the mix's next method from its receiver
- where: src/types/ticker.ts:15 (Ticked.next)
- scenario: Add a running mix on a grid through `ticker.add(mix)`. After syncing, the ticker calls an extracted `mix.next` without its receiver, so the mix cannot use its own clock via `this`. The ticker reports the resulting error on a microtask and falls back to another frame instead of sleeping until the next boundary. The grid tests' arrow-function stand-in does not need a receiver.
- evidence: read
- severity: high
- fix: src/engine/time/transport/ticker.ts, test/engine/time/transport/ticker-grid.test.ts
- size: line
- cause: detached method call
- confidence: sure

## The ticker's after contract promises callbacks on frames it deliberately skips
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Add a mix on a 100 ms grid, hold the ticker open, and register an after callback. At 16 ms the ticker syncs the mix but skips the callback, so a caller using the documented callback to observe every sync misses that frame. The grid test explicitly expects callbacks only at 0 and 100 ms in this sequence, so the after contract needs to describe the suppression.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: callback documentation predates boundary gating
- confidence: sure

## Anchoring to a layered cue's out mark waits until its fade has finished
- where: src/types/show.ts:52 (KindCue)
- scenario: Give a named kind cue two 1000 ms layers with a shared 500 ms length and a 100 ms fade-out, then start another cue at `{ of: 'intro', mark: 'out' }`. Both layers begin fading at 400 ms, but the anchor starts the next cue at 500 ms. The synthetic voice that carries the name tracks the layers' end and has no fade of its own, so its out mark answers with that end even when the layers agree on their fade start.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: layered out mark uses the synthetic voice's fade
- confidence: sure

## A show's default duration also reaches factories for cues with no scheduled end
- where: src/types/show.ts:139 (Show.duration)
- scenario: Play a 1000 ms show with a kind cue at 250 ms that freezes after and has no explicit length or end. Its non-motion factory receives `input.length === 750` even though the cue remains until the show stops. A factory relying on the documented claim that duration is read only for a default end may treat the supplied length as an explicit cue limit. Document the default factory length and its interaction with freeze.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duration documentation omits factory input
- confidence: sure

## The earliest resolver stops considering an older mark once its voice is compacted
- where: src/types/place.ts:33 (Query)
- scenario: Cue a top-level voice tagged `intro` at 100 ms and let it finish and compact into a retained departed record. Cue a second voice tagged `intro` at 500 ms, then anchor a sibling with `{ of: { tag: 'intro', resolver: 'earliest' }, mark: 'start' }`. With both marks still available, the documented earliest timestamp is 100 ms. The resolver puts the compacted record in a fallback and returns the 500 ms live match without comparing the two timestamps.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: retained and live candidates compete only within separate sets
- confidence: sure

## Files read
src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/trace.ts

<!-- done: 6 findings, files read: 7 -->
