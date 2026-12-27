## Placement copies can reverse the order of surviving mixes
- where: src/engine/history/tape/placed.ts:82 (standingCopies)
- scenario: Join four mixes on a transport and drop the first two. The remaining mixes have slots 2 and 3. Give the first survivor a pending numeric start anchor and the second survivor a pending start anchored to that voice by a named score. With the transport active, change its rate before asking for the follower's timing. The first copy is inserted with slot 0 and then overwritten to slot 2. The second copy is inserted with slot 1 ahead of it, then overwritten to slot 3. The placement pass now reads the lead's old start for the follower. The next live sync places the lead first and uses its new start for the follower.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/history/tape/ahead.ts, src/engine/history/tape/project.ts
- size: function
- cause: transport membership is sorted before the copy receives its actual slot
- confidence: sure

## Read-ahead starts a sleeping cue before its next grid boundary
- where: src/engine/history/tape/ahead.ts:178 (playTo)
- scenario: Follow the empty-mix setup in the grid test for cues between boundaries. Give a mix a 100 ms grid, sync at 0 and 130, then cue a constant patch that contributes 10. Project to 160. The unconditional move wakes the cue at sampled time 100, so the projection shows 10. A live sync at 160 stays in the same grid cell and leaves the cue pending, showing rest until the next boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the final projected move bypasses the live frame's grid advance check
- confidence: sure

## Eager record copying runs patch clone callbacks outside the live read guard
- where: src/engine/history/tape/copy.ts:62 (copyAhead)
- scenario: Probe a subject on a stateful patch with a custom clone callback, then start a positive-duration fade of that subject and create a projection. The eager store read clones the subject's state before the projection guards the live mix. If the clone callback calls `mix.touch(subject)`, that write succeeds during projection construction. Patch callbacks inside reads are supposed to reject writes to the live mix.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts
- size: function
- cause: eager subject capture precedes the live read guard
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->

