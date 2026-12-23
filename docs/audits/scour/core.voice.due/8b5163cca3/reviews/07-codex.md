## A blend can leave its first member playing when the second member's stagger throws
- where: src/engine/voice/cue.ts:76 (cue)
- scenario: Blend two patches with a shared named subject and a stagger callback that accepts the subject on the first call and throws on the second. Blend preflight never constructs the voices or asks the stagger callback. The first cue enters the mix and records itself before the second cue fails, so the caller receives no handles and the first member still affects subsequent probes. The failed blend should leave no member playing.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: blend commits each voice before later members finish callback-dependent preparation
- confidence: sure

## An anchored cue can remain in the mix after a span fit rejects it
- where: src/engine/voice/cue.ts:454 (enter)
- scenario: Give an existing span child an earliest anchor waiting for a named voice on an explicit score. Cue that voice on the score with a numeric anchor.start while the span's custom fit is set to throw. The new voice is inserted before place runs refloor, which calls the throwing fit. The cue throws before creating its handle or recording itself, but the voice stays in the mix and can play when the fit works again. The failed cue should leave no voice behind.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/time/spans.ts
- size: design
- cause: global anchor placement invokes span callbacks after cue insertion
- confidence: sure

## A voice already past its end loses its completion when ramped from rest
- where: src/engine/voice/due.ts:264 (dueOf)
- scenario: Sync, cue a 100 ms finite patch with rate 0 and seek 120, then call ramp(1, 100) on its handle before the next sync. The ramp replaces the earlier queue entry. endsAt now returns Infinity because a ramp starting from rest never crosses an edge behind its initial position, so the live voice is no longer queued and never finishes. A full walk sees that it is already past 100 and starts its exit on the next sync.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: queue uses a future crossing to detect an edge already passed
- confidence: sure

## A patch declaring a string host's length cannot be cued
- where: src/engine/voice/cue.ts:255 (hostLacks)
- scenario: Use a mix with a string host and a patch typed for that host that reads setting.host.length and declares reads: ['length']. The cue reports that host.length is missing even though the string exposes a numeric length, so the same patch only cues with a boxed host or without its read declaration.
- evidence: read
- severity: low
- size: line
- cause: host field lookup excludes primitives with accessible properties
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 4 findings, files read: 3 -->
