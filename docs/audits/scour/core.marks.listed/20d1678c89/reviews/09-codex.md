## A mark jumps to a different host timestamp as a reverse drive crosses it
- where: src/engine/marks/stamp.ts:37 (stampOf)
- scenario: At unit rate, play a voice's end at host 150 and reverse the mix at host 200. At host 249 the mix is at 151, so the end is dated through hostOf using the current offset of 98 and is listed at 248. At host 251 the mix is at 149, so the same end goes through playedStamp and is listed at its original host 150. A host querying a window around 150 loses the already played end while the reverse clock is still above it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: played marks use different host offsets on opposite sides of drive.now
- confidence: sure

## Marks played on the forward leg of a reversing ramp vanish on its backward leg
- where: src/engine/marks/stamp.ts:18 (reachOf)
- scenario: At mix and host time 200, ramp the mix from 1 to -1 over 400 ms. The mix reaches 300 at the turn. Cue a voice beforehand that ends at 275, then read marks after the reverse leg has returned to 250. The drive cannot revisit 275 and reachOf reports only max(250, 200), so playedStamp drops the end that the forward leg already crossed. A played mark should remain available at the timestamp of that crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: the drive's starting reading is used as its historical high-water mark
- confidence: sure

## An announced mark can disappear from a query at its own returned timestamp
- where: src/engine/marks/listed.ts:48 (announcedMarks)
- scenario: Announce a mark at host 0.1 ms on a mix with offset 0, then rebase to shift the offset by 100 ms. A broad marks query returns the mark at 100.1. Query that exact timestamp as both endpoints. Subtracting 100 from the returned timestamp gives 0.09999999999999432, so the range check excludes the announcement stored at 0.1. The inclusive query should return the mark at the timestamp just reported.
- evidence: read
- severity: low
- fix:
- size: function
- cause: host-time range endpoints are compared after a lossy inverse offset conversion
- confidence: sure

## Syncing along a reversing ramp moves an announcement's plotted mix time
- where: src/engine/marks/within.ts:45 (marksWithin)
- scenario: Sync a history-enabled mix at 0, ramp from 1 to -1 over 1000 ms, and announce a mark for host 250, as in the existing debugger test. The debugger initially plots it at mix time 187.5. Sync to host 250, where the drive reads 187.5. The seek shifts the offset to 62.5, so marksWithin now treats the same announcement as ahead at host 312.5 and plots it at 214.84375. Advancing along the same ramp should leave the mark where the debugger initially predicted it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the offset of the drive's current seek is applied to the drive's announcement timeline
- confidence: sure

## Expired voices remain reachable through cached score folds
- where: src/engine/marks/scored.ts:200 (scoredCut)
- scenario: On a shared transport with a short history window, let mix A finish a batch of voices on a score. In mix B, cue a long-lived voice anchored on the last end on that score while the finished voices are still in memory. The anchor's fold retains the score's gone array. When history expires the batch, scoredCut replaces or deletes the indexed array, and foldOf only drops its old array if the anchor reads it again. Once the anchor is placed and never reads again, the live voice in B can keep the whole expired batch and its patches alive for its lifetime while A remains on the transport.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: cached folds retain obsolete arrays of full voices
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 5 findings, files read: 5 -->
