## A role-only host probe can replace the full pose on the plot
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: A host reads a subject's full pose to draw it and then reads its hand role with the documented probe(subject, undefined, { role: 'hand' }) call for physics. The watcher records both as ordinary probes, so the panel plots the hand-only fold in place of the pose the host drew.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: role-filtered side reads are indistinguishable from full probes
- confidence: sure

## A subscriber that throws during a synchronous refresh disconnects every viewer
- where: packages/panel/src/wire.ts:149 (serve)
- scenario: Join the two ends with the synchronous Wire used in wire.test.ts. After serve starts, subscribe a viewer whose initial snapshot callback throws. That exception crosses wire.send back into serve's resubscribe, which closes the command listener and upstream relay. A subsequent healthy subscription cannot refresh or send a command to the page.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refresh failure tears down the entire relay
- confidence: sure

## A throwing event callback drops replies already queued for other subscribers
- where: packages/panel/src/wire.ts:71 (wireSource)
- scenario: With the synchronous joined wire, the first circles listener sends circles=false in response to circles=true and then throws. The false reply is already queued, but the exception skips the second listener and clears the queue. The second listener retains its pre-broadcast state even if that state was true and the page now reports false.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dispatch aborts and clears pending deliveries on a listener exception
- confidence: sure

## Backfill plots grid-rounded poses at unrounded times
- where: packages/panel/src/samples.ts:51 (backfill)
- scenario: On a mix with a 250 ms grid, select a subject after a second of recording. A backfill request at 300 ms reads the pose sampled at 250 ms but labels it 300 ms. Live frames label that pose 250 ms. The same history therefore plots at different times depending on when the subject was selected.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: backfill uses the requested time instead of the projection's sampled time
- confidence: sure

## One compacted announcement hides the whole plan
- where: packages/panel/src/marks.ts:27 (marksOf)
- scenario: Use a mix with a history store, let an announced mark page out within the panel's ten-second window, and keep a voice with an upcoming mark. Without preparing the archived slice, the combined host-range query throws HistoryMiss and the panel also drops the upcoming mark that a query of the future alone can still return.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one history query gates all displayed marks
- confidence: sure

## The plan drops announcements on the return leg of a rate ramp
- where: packages/panel/src/marks.ts:20 (marksOf)
- scenario: With a tape and an active mix, ramp from rate 1 to -1 over 160 seconds and announce a mark for 140 seconds into the ramp. The clock peaks 40 seconds ahead and returns to 17.5 seconds ahead at the announcement. The query ends at the first crossing of 30 seconds ahead, so it omits the announcement even though its mix time is in the plotted window. Extending the query alone still leaves the first-crossing test at line 32 rejecting the later crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: assumes each future mix time has one host crossing
- confidence: sure

## Switching to a wire merges subscriptions that share a callback
- where: packages/panel/src/wire.ts:96 (wireSource)
- scenario: Two consumers subscribe with the same event handler and keep their respective cleanup functions. With the in-page agent each subscription receives events and either can unsubscribe independently. With the wired Source the second consumer receives no initial snapshot and the first consumer's cleanup stops all deliveries to their handler.
- evidence: read
- severity: low
- fix:
- size: function
- cause: registrations are keyed by callback identity
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/samples.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 7 findings, files read: 10 -->
