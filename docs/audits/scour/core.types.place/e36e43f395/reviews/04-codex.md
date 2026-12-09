## Placement accepts mutually exclusive edges
- where: src/types/place.ts:70 (Placement)
- scenario: A typed cue with `anchor: { start: 100, in: 200 }` or `anchor: { out: 400, end: 500 }` compiles, then `checkPlacement` throws. Each edge pair is mutually exclusive and the type should reject both forms.
- evidence: read
- severity: low
- fix: src/engine/time/check.ts
- size: design
- cause: independently optional edge fields
- confidence: sure

## A composed anchor can silently ignore its fallback
- where: src/types/place.ts:49 (Anchor)
- scenario: A caller builds a typed anchor for a transition with `{ with: 'intro', any: [{ with: 'fallback' }] }`. The union accepts both selectors, and `resolve` takes the `any` branch first, ignoring `intro` even when it is available. The type should require a single selector and let callers express the fallback with one composition.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: nonexclusive selector union
- confidence: sure

## A score-local query can pick an announcement from another mix
- where: src/types/place.ts:30 (Query)
- scenario: On a shared transport, mix B announces `ready` on score `scene`. A top-level voice in mix A with `score: 'scene', anchor: { start: { with: 'ready' } }` starts at B's announcement. The query never names a score, so the documented mix-local lookup should keep it waiting. The same lookup against a voice named `ready` in B stays local as documented.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: line
- cause: announcement scope checked by effective score
- confidence: sure

## ArcVoice admits a reusable voice spec whose anchor aborts arc creation
- where: src/types/arc.ts:9 (ArcVoice)
- scenario: A reusable `VoiceSpec` with `anchor: { start: 100 }` can be passed as an arc's `enter` because structural assignment permits the omitted field. The arc copies that anchor, sets its own child start, and cues the owner before the child rejects the competing starts. The type should reject an anchored voice used as a part, and a rejected part should leave no arc owner behind.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts
- size: design
- cause: omitted fields survive structural assignment and spreading
- confidence: sure

## Seeking makes the outline forget a voice's last successful lane decision
- where: src/types/outline.ts:71 (OutlineVoice.lane)
- scenario: With history enabled, cue a lane-compatible keys voice, probe it on lanes, then seek to an earlier frame in which it already existed. Call `describe()` before probing again. History clears `laned`, and the prior on-lane voice has no `offLane`, so the outline says `new` despite the earlier probe. The documented last decision was on-lane.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts, src/engine/lanes/qualify.ts, src/engine/voice/voice.ts
- size: design
- cause: diagnostic decision derived from disposable lane membership
- confidence: sure

## A cue's explicit length silently stops limiting playback when it freezes after
- where: src/types/show.ts:72 (KindCue.length)
- scenario: Set `length: 200, freeze: 'after'` on a cue whose factory returns a 1000 ms keys patch. The kind receives 200, but `playKind` sets no end and the patch keeps advancing past 200 until its own endpoint. The type documentation promises a playback limit. It should state that the length only informs the factory in this combination, or the implementation should enforce the declared playback limit.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: freeze skips the scheduled end
- confidence: sure

## ShowHandle exposes per-subject fades that its owner rejects
- where: src/types/show.ts:175 (ShowHandle)
- scenario: A host uses the handle returned by `play` and calls `show.fade({ subject: sprite, over: 200 })`. The call typechecks through `Handle`, then throws because the returned handle owns the show and can only fade as a whole. The return type should expose the owner's fade signature.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: show handle extends the ordinary voice handle
- confidence: sure

## KindInput labels a scheduling limit as the cue's actual length
- where: src/types/show.ts:152 (KindInput.length)
- scenario: A kind receives `length: 500` for a cue with a 500 ms window and returns a 100 ms patch. A factory using that argument to calculate the actual time at which the cue will finish gets 500, although the cue ends at 100. The type comment should describe the supplied nominal window or part duration, since the factory's result determines how long a kind cue can actually play.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: scheduling input documented as resulting runtime duration
- confidence: sure

## A kind cue's name points at its first layer's end
- where: src/types/show.ts:43 (CueBase.name)
- scenario: Name a two-layer cue `intro`, with a 100 ms first layer and a 500 ms second layer. A following cue with `start: { after: 'intro' }` starts after 100 ms, while the named cue is still playing. The type describes the name as identifying the cue and its layers as placed and faded together, but `playKind` assigns the name only to the first voice.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: first layer stands in for the cue
- confidence: sure

## KindCue accepts timing combinations that play always rejects
- where: src/types/show.ts:72 (KindCue)
- scenario: A cue with `length: 200, end: 500` or with `freeze: 'after', end: 500` is assignable to `Show.cues`, then fails validation before any cues play. The type should express both timing restrictions.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: timing fields are independently optional
- confidence: sure

## An arc cue can typecheck without any playable piece
- where: src/types/show.ts:104 (ArcCue)
- scenario: A show author sets `{ name: 'transition', hold: 300 }` or gives `enter: []` with no other parts. Both satisfy `ArcCue`, but `play` rejects the show for having no pieces in that cue. The type should require a part containing a piece.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: all parts are optional and arrays may be empty
- confidence: sure

## A typed booker can receive a hit event of another type
- where: src/types/place.ts:145 (BookOptions)
- scenario: Extend the documented sound-booking pattern with `mix.book<string>` and use `item.event.toLowerCase()` for hits. A second voice tagged `sound` can legally provide an object hit event. The booker forwards the object to the string callback, which throws. The event type should be unknown unless the API ties it to the producing voices or validates it before delivery.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: design
- cause: callback type parameter is independent of event producers
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 12 findings, files read: 4 -->
