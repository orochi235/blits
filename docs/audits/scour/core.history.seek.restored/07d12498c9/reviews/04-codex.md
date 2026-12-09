## A freed index past the plotted list stays unpositioned when reused
- where: src/engine/history/seek/places.ts:107 (Places.place)
- scenario: Plot one subject with an array containing two coordinate pairs, place a second subject at index 1 without calling put, drop it with history off, and place a replacement. It reuses index 1 and should read the second pair under the documented reuse rule. The old unpositioned flag remains set, so around gives the replacement zero weight even if the pair is at the center of the ball.
- evidence: read
- severity: medium
- size: line
- cause: unpositioned flag survives index reuse
- confidence: sure

## Rewinding before a dropped subject's first sighting can keep its state indefinitely
- where: src/engine/history/seek/restored.ts:129 (Restored.back)
- scenario: In a long-lived stepping voice with a short history window, sync, probe two fresh string IDs for the first time on the next frame, drop both, then seek to the frame before the probes. Make a host call such as touch to discard the pending replay, and leave both IDs alone. No record existed for either ID at the seek point, so restore would return undefined if asked, but each future record stays in the strong went store. History expiry does not see the discarded leavings. Repeating with fresh IDs retains state from each discarded run.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: lazy restoration retains future-only records under value keys
- confidence: sure

## A seek can reuse a target rejection from after the sought frame
- where: src/engine/history/seek/leavings.ts:64 (Leavings.at)
- scenario: Keep a general voice with a target predicate and record a frame before the voice has seen a subject. In a later frame probe that subject while target returns false, then drop it. Seek to the earlier frame, make the subject eligible, and probe. The leaving supplies the rejected record directly to Restored.from, bypassing heldAt's metSeq check. Restore changes its metSeq to Infinity but still returns it. The next probe reuses that rejection instead of asking target on the subject's first sighting on this branch.
- evidence: read
- severity: medium
- size: function
- cause: a leaving's rejected record is accepted before its sighting frame
- confidence: sure

## A cue made after a booker's probe is included in the frame it already read
- where: src/engine/history/seek/cut.ts:15 (beforeRead)
- scenario: In a booker's take callback during sync, probe and then cue a contributing voice on the same mix. The probe has set looked, but syncing stays true through the callback, so noteCue marks the cue early. A later project({ frame }) includes that voice in the frame the callback saw without it. The same probe and cue after sync marks the cue late and excludes it from the projected frame.
- evidence: read
- severity: medium
- size: function
- cause: syncing overrides an observed first read
- confidence: likely

## Dropped indices and voice records accumulate after paused frames expire
- where: src/engine/history/seek/places.ts:189 (Places.prune), src/engine/history/seek/leavings.ts:38 (Leavings.expire)
- scenario: With an in-memory tape, pause at the first mix time and keep syncing on an advancing host clock. In each numbered frame place and probe a fresh subject in a long-lived voice, then drop it. Frames.push eventually removes the old numbered frames, and no frame before the oldest kept paused frame is available. The parked indices and voice leavings from those expired frames still accumulate because their mix time never falls below the cutoff. A fresh placement keeps allocating indices instead of reusing those history can no longer restore.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/plot.ts, src/engine/voice/drop.ts, src/engine/history/leave-expiry.ts
- size: design
- cause: expiry considers mix time without retained frame boundaries
- confidence: sure

## Files read
src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/places.ts
src/engine/history/seek/restored.ts
src/engine/history/seek/store.ts
<!-- done: 5 findings, files read: 5 -->
