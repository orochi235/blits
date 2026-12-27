## Arc piece voices keep names reserved for show cues
- where: src/types/show.ts:36 (CueBase.name)
- scenario: Play a show with a cue named "intro" and a later arc whose kind returns a voice named "intro". `mix.describe()` reports two voices named "intro", and the piece also contributes marks under that name. The show promises to remove the name from a factory voice when it belongs to a cue.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: cue-name filtering runs only for kind cues
- confidence: sure

## The first hold on an empty ticker calls after without a wake
- where: src/types/ticker.ts:74 (Ticker.hold)
- scenario: Register an after callback on a new ticker, then call hold before adding a mix or calling wake. Its first frame runs the callback even though nothing can show and nothing woke. Subsequent held frames suppress the callback as documented.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: ticker starts with a synthetic wake pending
- confidence: sure

## Cues on a named show owner still play on the unnamed score
- where: src/types/show.ts:183 (Kind)
- scenario: Call `play(mix, show, kinds, {score: 'scene'})` with a cue named "intro", then anchor a voice in a second mix on the same transport to `{with: {score: 'scene', name: 'intro'}}`. The intro cue has no score, so the query never finds it. The documented score inheritance should make the cue available on "scene".
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: play assigns the score only to the show owner
- confidence: sure

## An empty composite produced by filtering candidates strands a voice
- where: src/types/place.ts:54 (Anchor)
- scenario: Build a start anchor with `{all: tracks.filter(track => track.enabled).map(track => ({after: track.name}))}`. When the user switches off every prerequisite, the resulting well-typed cue stays pending forever. All zero prerequisites are satisfied, and if the engine cannot give an empty composite a timestamp it should require a nonempty group or reject the cue at the call.
- evidence: read
- severity: low
- fix: src/engine/time/anchor.ts
- size: line
- cause: empty composite reduces to an unknown mark
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
