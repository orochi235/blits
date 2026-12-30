## A paused transport retains a weak-reference wrapper for every discarded projection
- where: src/engine/history/tape/outstanding.ts:26 (outstand)
- scenario: A scrubber repeatedly calls `m.project(t).probe(subject)` while the transport stays paused without syncing or cueing, and discards each projection. The projection can be collected, but every WeakRef wrapper remains in `made`, and an eventual subject drop scans the entire accumulated list. Memory and drop work should track the outstanding projections, with dead entries reclaimed even while the frame stays the same.
- evidence: read
- severity: medium
- size: function
- cause: append-only weak-reference array
- confidence: sure

## A subject drop can hang when a projection callback makes another projection
- where: src/engine/history/tape/outstanding.ts:42 (settleOutstanding)
- scenario: A patch callback saves a read-only `m.project(t)` for a later read and returns a contribution. With a projection already outstanding, call `m.drop(subject)`. Settling that projection invokes the patch, which appends another projection to the very array the drop is iterating. Each new entry invokes the callback and adds another entry, so the drop never reaches cleanup. It should settle a finite set of projections held when the drop began.
- evidence: read
- severity: medium
- size: line
- cause: traversal of a list that callbacks can extend
- confidence: sure

## A numbered projection can sample an earlier frame on a later grid
- where: src/engine/history/tape/project.ts:120 (projectAll)
- scenario: With tape history and a 10 ms grid, pause at 125 ms and save the number of a frame that shows a clock-driven ramp sampled at 120 ms. Sync again while paused to start a later frame at 125 ms, then change the grid to 5 ms. Project the earlier saved frame number. The cut selects the earlier frame, but the copied grid line takes the later setting at 125 ms and samples 125 instead of 120.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: design
- cause: historical sampling uses mix time without the frame cut
- confidence: sure

## Dropping a subject can change an outstanding projection of another mix
- where: src/engine/history/tape/project.ts:242 (projectAll, settle)
- scenario: Put two mixes A and B on a transport with no history. Plot a subject at the center of a ball in A, and cue B with a nonzero contribution weighted by `A.around(ball)`. Keep a transport projection ahead, then drop the subject from A before probing B through that projection. The drop settles only A's answer. B's first probe reads the shared position table through A's copy, now finds no position, and loses the contribution it would have had before the drop.
- evidence: read
- severity: medium
- size: design
- cause: drop settles the source mix only while projected signals can read positions across mixes
- confidence: sure

## Projection treats a moving around ball as clock-driven input
- where: src/engine/history/tape/standing.ts:19 (unfit)
- scenario: Use an `around(ball)` weight on a numeric channel, plot and probe a subject at its center at 100 ms, then move the ball far away by writing to it directly, as the `around` API documents. Sync to 200 ms and project back to 100 ms with no history. The backward eligibility check accepts the voice, so the read uses today's ball and loses a contribution that was visible at 100 ms. An ahead assessment likewise reports `exact` for a channel currently fed by this signal, even though the host can move the ball before that time.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/doubt.ts, src/engine/mix/signals/around.ts
- size: function
- cause: mutable spatial input is missing from projection eligibility and certainty checks
- confidence: sure

## A numbered projection can pick up a later scoped host touch
- where: src/engine/history/tape/project.ts:344 (copyBack)
- scenario: Enable history with inputs and cue a stateless patch that declares a host field. Probe a subject after a scoped touch and make a projection of that frame number. Before the next sync or cue, change the field, touch the same subject again, and probe it live. The projection's first probe now uses the later scoped snapshot, because it reads the live touch frame lazily. If the projection had already probed that subject before the second touch, its scoped view would still give the earlier value. Its recorded answer should be independent of when the subject was first asked.
- evidence: read
- severity: medium
- size: function
- cause: lazy scoped host view closes over a mutable frame
- confidence: sure

## Files read

src/engine/history/tape/doubt.ts
src/engine/history/tape/outstanding.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 6 findings, files read: 4 -->
