## The outline drops an explicit start when the voice uses an anchor for its end
- where: src/types/outline.ts:66 (OutlineVoice.anchor)
- scenario: Cue a voice with `start: 250` and `anchor: { end: 900 }`. The cue uses host time 250 for the start, but the outline reports only `{ end: 900 }`. A graph drawn from the outline has no way to distinguish this voice from one cued to start immediately with the same end. The outline should carry both placement edges.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: function
- cause: placement snapshot copies only spec.anchor
- confidence: sure

## A factory's documented length differs for a cue starting beyond the show duration
- where: src/types/show.ts:175 (KindInput.length)
- scenario: Play a show with `duration: 1000` and a cue starting at 1200 with neither length nor end, for example after shortening the show without moving its last cue. The factory gets length 0, while the documented time from the cue's start to the show's duration is -200. The contract should describe the zero clamp that makes the cue an instant.
- evidence: read
- severity: low
- fix:
- size: line
- cause: length contract omits the zero clamp
- confidence: sure

## Unsubscribing an after callback during the frame still lets it run
- where: src/types/ticker.ts:67 (Ticker.after)
- scenario: Register a callback that tears down a view and unsubscribes its render callback, then register that render callback. On the next shared frame the teardown runs first, but the ticker calls the unsubscribed render against the torn-down view. The unsubscribe should prevent a callback that has yet to run from starting, as removal already does for mixes in the sync phase.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: callback snapshot is called without checking registration
- confidence: sure

## History keeps a departed mark that the documented next resolver still skips
- where: src/types/place.ts:26 (Query)
- scenario: With 1000 ms of history, sync at 0 with a named 100 ms voice cued at 0 with `loop: false` and no fade. Sync through its end to 200, then cue another voice with `anchor: { start: { of: { name: 'lead', resolver: 'next' }, mark: 'end' } }`. The lead's end at 100 is within history's reach. The pick still rejects times earlier than the new cue's current floor at 200, so the documented historical lookup does not place the cue. The contract should state the separate lower bound imposed by the asking voice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: retention window documented as the resolver's time window
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
