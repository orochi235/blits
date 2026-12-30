## A pending next anchor can skip the voice mark it already selected
- where: src/engine/time/resolve.ts:297 (pickMark)
- scenario: In a mix without history, cue two short voices named beat starting at 100 and 400, then cue a follower with `anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 250 } }`. It initially places at 350. Once the first beat leaves, the second live beat makes `picked.any` true, so the departed first beat cannot answer even though the follower's remembered cutoff is still 100. The follower moves to 650 while still pending. The pending-next decision in docs/decisions.md says to keep the original mark eligible while the offset start waits. Even with no live match, the departure cutoff independently makes the first mark ineligible after the clock passes it.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: design
- cause: remembered voice picks retain only a cutoff, while retirement changes candidate priority and eligibility
- confidence: sure

## A sibling's fade-in mark loses its absolute date on a stopped owner
- where: src/engine/time/resolve.ts:285 (pickMark)
- scenario: Use the stopped owner from test/engine/time/origin-floor.test.ts. Anchor its child to an external mark at 300 and give the child a 20 ms fade in. A second child anchored at `{ of: 'kid', mark: 'in' }` should wait until 320. The mark is dated 320, but `pickMark` classifies it as an ordinary sibling mark because the floor case checks only `start`. Resolve converts it to the shared owner reading of 100 and suppresses its absolute floor, so the second child can start while the first is still pending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute mark classification is limited to sibling starts
- confidence: sure

## The first next pick can skip an announcement crossed by one sync
- where: src/engine/time/resolve.ts:259 (pickMark)
- scenario: Sync at 0, cue a voice waiting on `{ with: { name: 'beat', resolver: 'next' } }`, and then announce beat at host time 100. Without a marks read or intervening sync, sync at 110. Announcing stirs the mix without placing its voices. At 110 the anchor has no previous pick and its own start is still Infinity, so the cutoff is 110 and the beat at 100 is skipped. Syncing at 90 before 110 picks the same beat and starts the voice at 100. The first pick should see a beat crossed after the voice began waiting.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-pick cutoff uses the incoming sample instead of the waiting interval
- confidence: sure

## A future stop collapses a later external mark to the start of the stop
- where: src/engine/time/resolve.ts:149 (resolve)
- scenario: At mix time 0 ramp an owner from rate 1 to 0 over 100 ms. Announce a scored beat at 300 and cue a child of that owner to start with the beat. Before the ramp ends, the owner's projected reading at 300 is its final reading of 50. The floor test uses the current nonzero heading and drops the beat's absolute date. A marks read can therefore date the child at 100, when the owner first reaches 50, even though the beat is at 300. A booker with enough lookahead can schedule the wrong date.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stationary ambiguity is checked at the current sample instead of at the target time
- confidence: sure

## An all join uses the first event when an owner's clock runs backward
- where: src/engine/time/resolve.ts:89 (resolve)
- scenario: Let an owner run forward to mix time 100 and then set its rate to -1. A playing child with an out anchor of `{ all: [{ with: { score: 's', name: 'one' } }, { with: { score: 's', name: 'two' } }] }` follows announcements at 120 and 140. Those convert to owner readings 80 and 60. The join picks 80 as the larger value and places the fade at 120, before the second event. An any join makes the reciprocal error. The join needs to order the dated events before choosing the owner's local reading.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: design
- cause: local clock readings are used as chronological sort keys
- confidence: sure

## A backdated external out mark moves across an owner's rate change
- where: src/engine/time/place.ts:223 (outNext)
- scenario: Run an owner at rate 1 to mix time 200, change its rate to 2, and then announce a scored mark dated 150 under history. A playing looping child anchored to that mark for its out gets local time 150 from the owner's historical reading. outNext inverts 150 using the owner's current rate anchored at 200, yielding mix time 175. The unshifted external mark calls for a fade starting at 150. This changes the fade progress reported for a late mark.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: a historical clock reading is inverted through the current clock
- confidence: sure

## An unresolved alternative can block any after a known event passes on a reversing owner
- where: src/engine/time/resolve.ts:138 (resolve)
- scenario: At mix time 100 turn an owner backward while a looping child is playing. Give the child an out anchor of `{ any: [{ with: { score: 's', name: 'beat' } }, { with: { score: 's', name: 'fallback' } }] }`, announce beat at 120, and leave fallback unannounced. At sync 125 the known beat has passed, so the documented any join should let the child begin fading at 120. The unknown branch is always bounded by negative infinity while the owner runs backward, so the any join remains unresolved and the child keeps playing without that fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unknown alternatives have no chronological lower bound on reversing clocks
- confidence: sure

## Adding an anchor drops voice options supplied by stable prototype getters
- where: src/engine/time/anchor.ts:143 (readSpec)
- scenario: Pass cue a class instance with an own patch field and a prototype getter `get rate() { return 2; }`. With no placement, readSpec passes it through and the voice runs at rate 2. Add an own `anchor = { end: 500 }` field to the same spec and readSpec spreads the instance, discarding the getter and silently running the voice at rate 1. Adding an end placement should preserve the supplied rate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: conditional spread omits inherited spec fields
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 8 findings, files read: 5 -->
