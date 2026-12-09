## Placement accepts competing edges that cueing always rejects
- where: src/types/place.ts:70 (Placement)
- scenario: A caller combines a reusable `{ start: 100 }` placement with `{ in: 150 }`, or adds `end` to a placement that already has `out`. Both assignments typecheck, but placement validation throws. The type should express the documented mutual exclusion for each edge pair.
- evidence: read
- severity: medium
- size: design
- cause: independent optional fields for mutually exclusive edges
- confidence: sure

## KindCue accepts competing playback limits and explicit ends for after-frozen cues
- where: src/types/show.ts:72 (KindCue)
- scenario: A caller adds `end: 1000` to a kind cue with `length: 500`, or sets `freeze: 'after'` on a kind cue with an explicit `end`. Both objects typecheck as show data, but `play` rejects them before cueing. The type should rule out these two invalid combinations.
- evidence: read
- severity: medium
- size: design
- cause: independent optional fields for incompatible cue options
- confidence: sure

## ArcSpec accepts a freeze setting through a reused owner spec
- where: src/types/arc.ts:47 (ArcSpec)
- scenario: A caller spreads a reusable owner configuration containing `freeze: 'after'` into an arc spec with an enter part. The spread field bypasses excess-property checking, so the call typechecks, but `cueArc` rejects it. Declare `freeze?: never` as already done for `remap`.
- evidence: read
- severity: low
- size: line
- cause: omitted field remains assignable through structural typing
- confidence: sure

## Anchor accepts multiple selectors and silently discards one
- where: src/types/place.ts:49 (Anchor)
- scenario: A caller changes an anchor with `{ ...{ after: 'intro' }, with: 'chorus' }`. The object satisfies the union, but both validation and resolution choose `after`, so the voice follows the intro's end. The type should require one selector, including for joins.
- evidence: read
- severity: medium
- size: design
- cause: structurally overlapping union members
- confidence: sure

## ArcVoice accepts a start anchor that conflicts with the arc's generated start
- where: src/types/arc.ts:9 (ArcVoice)
- scenario: Reuse an anchored voice spec with `anchor: { start: { after: 'intro' } }` as an arc's enter. The type accepts it. `cueArc` retains the anchor and assigns the part a numeric start, then `mix.cue` rejects the resulting placement. This check runs after the arc owner has been created. Keep supported out/end anchors while excluding start/in anchors for parts.
- evidence: read
- severity: medium
- size: design
- cause: inherited placement type admits an edge controlled by the arc
- confidence: sure

## Arc parts can truncate a slowed patch before it reaches the promised last frame
- where: src/types/arc.ts:25 (ArcVoice.duration)
- scenario: Cue an enter with a 400 ms patch at `rate: 0.5`, followed by an active part. The default boundary is 400 ms on the arc clock because `lengthOf` ignores the rate, so the enter hands over at 200 ms of patch playback. The documented edge-frame behavior requires a default boundary consistent with playback speed, or an explicit contract requiring a duration override.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts
- size: function
- cause: part length uses voice time as arc time
- confidence: sure

## OffLane's calls description omits that two wide function voices can qualify together
- where: src/types/outline.ts:107 (OffLane)
- scenario: Play two otherwise eligible wide stateless fn patches writing the same numeric vec channel. Neither has a writer unlike itself, so the documented criterion suggests `calls`. In `keepCallsOff` the second non-crowd fn sets `others` on that channel and both qualify. The documentation should distinguish non-crowd peers from crowd peers.
- evidence: read
- severity: low
- size: line
- cause: diagnostic documentation omits the non-crowd peer exception
- confidence: sure

## KindVoice accepts anchor settings that play replaces for a kind cue
- where: src/types/show.ts:144 (KindVoice)
- scenario: A factory returns a voice with `anchor: { end: 500 }` under a kind cue with no explicit limit. It typechecks, but `playKind` replaces its anchor with the cue's placement and the factory's end is discarded. The factory return type should express the placement restrictions for the kind cue path.
- evidence: read
- severity: medium
- size: design
- cause: factory return type inherits placement controlled by the cue
- confidence: sure

## ShowHandle allows subject-scoped fades on a show owner
- where: src/types/show.ts:175 (ShowHandle)
- scenario: A caller invokes `play(...).fade({ subject, over: 150 })` to fade one subject from a running show. The inherited signature allows it, but the returned handle is an owner and the runtime throws. Extend `OwnerHandle`, which already excludes subject-scoped fades.
- evidence: read
- severity: medium
- size: line
- cause: show handle inherits the general voice fade signature
- confidence: sure

## ShowHandle's cue groups do not expose the documented arc release operation
- where: src/types/show.ts:180 (ShowHandle.cues)
- scenario: In the example in `docs/show.md`, the caller knows cue 2 is an arc. Even after checking the group length, its first handle may be a `Handle` from a one-voice kind cue, so `handle.cues[2][0].release()` does not typecheck. The API needs a way to distinguish the arc group or preserve the input cue's kind in the returned type.
- evidence: read
- severity: low
- size: design
- cause: overlapping group shapes lose the cue kind
- confidence: sure

## KindCue describes length as a playback limit even when the cue freezes after
- where: src/types/show.ts:66 (KindCue.length)
- scenario: Give a kind cue `length: 500` and `freeze: 'after'`, with a factory returning a 1000 ms patch regardless of the length hint. The voice reaches its final frame at 1000 ms and freezes there. `playKind` deliberately skips placement in this combination and passes 500 only to the factory. The length property's documentation should state that exception.
- evidence: read
- severity: low
- size: line
- cause: length documentation omits the after-freeze exception
- confidence: sure

## BookOptions lets a booker assert an event type the mix does not enforce
- where: src/types/place.ts:168 (BookOptions.take)
- scenario: Register `mix.book<string>(...)` and call `item.event.toUpperCase()` for hits. Cue a voice with `hits: [{ at: 100, event: { note: 'C4' } }]` on that same mix. Both calls typecheck, but the booker forwards the object unmodified and the callback throws. The event should remain unknown unless the API couples hit producers to the event type or validates it.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/mix/mixer.ts
- size: design
- cause: consumer-selected event type is unrelated to producer payloads
- confidence: sure

## ArcCue accepts a cue with no part to play
- where: src/types/show.ts:104 (ArcCue)
- scenario: Build a show cue by starting with common fields such as `{ name: 'transition', start: 200 }` and conditionally adding parts. With no part chosen, the result still satisfies `Cue`, but `play` fails validation and schedules none of the show. Require at least one playable part in the arc variant.
- evidence: read
- severity: medium
- size: design
- cause: every field that identifies a playable arc is optional
- confidence: sure

## ArcSpec documents out as the exit start even when a fade skips the exit
- where: src/types/arc.ts:55 (ArcSpec.exit)
- scenario: Cue an arc with an open active hold and an exit, then call `fade()` before releasing it. A second voice anchored to the arc's `out` starts at the fade, even though the exit never plays. The property documentation should qualify the exit boundary as the natural out and describe the earlier fade boundary.
- evidence: read
- severity: low
- size: line
- cause: mark documentation omits early fade behavior
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
<!-- done: 14 findings, files read: 4 -->
