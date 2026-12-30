## Closing a ticker can unsubscribe a mix twice
- where: src/engine/time/transport/ticker.ts:319 (ticker.close)
- scenario: A custom Ticked returns an unsubscribe that calls its own ticker remove while disconnecting its wake source. A host calls close with that registration still active. The close loop calls the unsubscribe while the registration is still in unwakes, so the remove also calls the unsubscribe. A single registration's source should be disconnected once.
- evidence: read
- severity: low
- size: function
- cause: registrations remain live during unsubscribe
- confidence: sure

## A capped ticker can skip a backward clock reading and lose the reset
- where: src/engine/time/transport/ticker.ts:186 (frame)
- scenario: A ticker capped at 60 fps syncs at 0 and 17 ms with a mix that needs every frame, leaving last at 16.667 ms. Its custom clock then reads 16.8 ms before advancing to 34 ms. The frame recognizes the backward reading relative to the last sync but skips it under the cap because 16.8 is above the grid timestamp. The mix sees only forward readings and the cap never resets for the rollback.
- evidence: read
- severity: low
- size: line
- cause: the cap compares against the grid instead of honoring the detected rollback
- confidence: sure

## A ticker can call a mix's next after its inert getter closes the ticker
- where: src/engine/time/transport/ticker.ts:26 (dueOf)
- scenario: A custom Ticked detects a disposed source from its inert getter, closes the ticker, and returns false. The ticker closes and unsubscribes the mix, then calls that mix's next against the disposed source. Closing during the getter should end polling the registration.
- evidence: read
- severity: low
- size: function
- cause: registration is checked only after both callbacks
- confidence: sure

## A mix joined on the second frame at one host time appears on the first
- where: src/engine/time/transport/joined.ts:117 (joinedHere)
- scenario: On a taped transport with an active mix, sync twice at 100 ms and save the first frame number. Make a second mix on the transport after the second sync, with no recorded call between the two syncs. Sync at 150 ms and seek to the saved frame. Both frames have host time 100 and the same tape prefix, so transport.has reports the second mix present before it joined.
- evidence: read
- severity: medium
- size: function
- cause: join records omit frame identity
- confidence: sure

## A bounded tape without eviction notices leaves discarded branch stamps in memory
- where: src/engine/time/transport/stamps.ts:174 (Stamps.prune)
- scenario: A TapeMaker implementing the public Tape interface retains a fixed number of alternate futures and omits the optional eviction notices. Repeatedly seek to the same recent frame and record a new future at the same host time, as when trying different cue settings. The tape can keep its branch count fixed while Stamps retains every discarded future's metadata. Their stamps and common predecessor stay inside the current history window, so the timestamp cutoff cannot reclaim them.
- evidence: read
- severity: low
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: timestamp-only pruning cannot see discarded in-window branches
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/ticker.ts

<!-- done: 5 findings, files read: 4 -->
