## Forgotten child starts lose their absolute floor on a stationary owner
- where: src/engine/voice/gone/departed.ts:71 (departedMark)
- scenario: In a mix without history, pause an owner at mix time 100, then start one child from a scored announcement at 150 while the owner stays paused, as in test/engine/marks/scored.test.ts. Keep a second child holding the owner open and fade the first child out after it starts. Before the fade its start is clamped by startFloor to 150. After it leaves, its owner-relative start inverts to 100 and a top-level follower anchored to that start plus a delay is placed 50 ms early.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: function
- cause: absolute start floor omitted from departure record
- confidence: sure

## Paging history retains every departed cue in RAM indefinitely
- where: src/engine/voice/gone/departed.ts:77 (departureReach)
- scenario: Run a mix with short in-memory history, a store, and a recurring stream of identical short one-shot cues with the same name and writes, each with an as descriptor and a working revive function. Every paged cue has a finite end, so each passes lastOf(d) >= -Infinity and enters ahead. The expiry pass uses the same -Infinity cutoff. Even with one match signature and no anchors, the mix keeps one RAM entry per cue for the entire session instead of letting the store carry old history.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts, src/engine/history/paging.ts, src/engine/time/resolve.ts
- size: design
- cause: disk reach used as the in-memory expiry cutoff
- confidence: sure

## Forgetting a child during its owner's pause moves the child's old end to the pause
- where: src/engine/voice/gone/departed.ts:282 (onClock)
- scenario: With short history, play a named child until it ends at 90, keep its owner open with a looping sibling, and pause the owner at 100. Keep syncing until the child leaves history. A top-level anchor querying its scored end would read doneAt = 90 while the child is remembered. At departure, ownerReading evaluates 90 through the current zero-rate clock and stores the owner's elapsed 100. departedMark then inverts that to mix time 100, moving the end just because history expired.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: function
- cause: old mark converted through the current clock instead of its historical clock
- confidence: sure

## Retrying a failed stretch page adds the same stretch to the page again
- where: src/engine/voice/gone/lives.ts:519 (prune)
- scenario: In a stored mix, queue two spring changes in one frame, one due shortly and one booked far ahead. Probe after the first change is older than the memory window while the second is still pending. The pending change keeps the shared frame open, so prune caches the outgoing stretch and then calls the store. If the store throws on the stretch write, the live list still contains the outgoing stretch. The next probe collects it again and concatenates it with the cached copy. Repeated failures keep growing the payload for one stretch, and eventual success persists duplicates.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/lives.ts
- size: line
- cause: paging cache published before the store write succeeds
- confidence: sure

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/release.ts

<!-- done: 4 findings, files read: 3 -->
