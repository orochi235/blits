## Baseline reconstruction splits references shared with a Map
- where: src/engine/mix/debug/baseline.ts:32 (Path.save)
- scenario: A driver returns { events, groups: new Map([['all', events]]) } for its event log. The baseline encodes events as an ArrayFrame but retains the Map with its original reference. Rebuilding makes a new events array outside the Map, while each live snapshot still has one shared array. The shared-transport check reports a mismatch even with identical output. The earlier ruling's structural-only comparator has been replaced by sameOutput, which traverses Maps and checks reference correspondence.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: design
- cause: retained containers bypass graph reconstruction
- confidence: sure

## Independent prefix reuse merges references that separate on a later frame
- where: src/engine/mix/debug/baseline.ts:99 (reusePrefix)
- scenario: An output has two event lists { a: [event], b: [event] }. On the next frame the driver copies the entry in b, retaining equal fields but giving the lists separate entries. Each path independently accepts the same old node for a different fresh entry. The rebuilt baseline still aliases the entries, so sameOutput rejects the identical shared run. The previous structural-only comparison would have accepted the rebuilt output.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: design
- cause: prefix reuse checks fresh-to-old correspondence only
- confidence: sure

## Growing logs of Maps or Sets lose prefix sharing altogether
- where: src/engine/mix/debug/baseline.ts:108 (reusePrefix)
- scenario: In a growing event log with a Map of fields per event, comparison describes each Map through newly allocated entry arrays. Those transient arrays enter the pairs returned by pairOutputPrefix and were never saved by Baseline. Reuse therefore fails even for an unchanged prefix, and a baseline retains a separate copy of the entire accumulated log on every frame, with quadratic storage.
- evidence: read
- severity: medium
- fix: src/engine/history/host-equal.ts
- size: design
- cause: synthetic comparison nodes included in reuse mapping
- confidence: sure

## An appended cyclic array keeps a back-reference to an older frame
- where: src/engine/mix/debug/baseline.ts:59 (Path.saveArray)
- scenario: A growing log includes a record with a back-reference to the log itself, such as events[0] = { log: events }. When another event is appended, pairOutputPrefix starts by treating the two root arrays as corresponding and omits that pair from the result. The reused record still points to the previous ArrayFrame. The baseline thus reconstructs a reference to the shorter array where the identical shared run points back to the current array. The structural comparator in the earlier ruling has been replaced by sameOutput, which checks reference correspondence.
- evidence: read
- severity: low
- fix: src/engine/history/host-equal.ts
- size: function
- cause: reused prefix closes over the previous array frame
- confidence: sure

## The size limit is never checked on shared, paused, or replayed runs
- where: src/engine/mix/debug/drivercheck.ts:273 (checks)
- scenario: A driver supplies size and limit on both run variants. Its shared-transport path retains each emitted frame in a private cache instead of evicting it, while the standalone path stays bounded. Both return the same output. The only size measurements occur on the standalone short-history run, so even a shared run that goes over its limit during the check passes.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: design
- cause: bounds checked in only one playback mode
- confidence: sure

## Replay after reversing can stay paused when recorded calls lie ahead
- where: src/engine/mix/debug/driver-run.ts:93 (stand)
- scenario: A restoring scene plays forward, cues a voice during that stretch, then reverses past the cue and is still reversing when the check ends its initial playback. stand writes rate 0 and syncs, but the pending recorded cue keeps the transport's drive active. The seek reanchors that drive with its rate still 0. Subsequent syncs cannot play through the selected forward stretch, so even output that reads the correct mix time can fail the seek comparison.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, src/engine/mix/debug/driver-replay.ts
- size: design
- cause: stopping a reverse drive does not restore taped forward playback
- confidence: sure

## Mismatch messages omit the values of Dates, Maps, and Sets
- where: src/engine/mix/debug/outputs.ts:116 (difference)
- scenario: The drivercheck test for a Map beside a callable changes the value of the Map's value entry from 0 to 1 on a shared transport. sameOutput sees the change, but both rendering and difference enumerate object fields, so the output reads as the same record with value:{} on both sides, with only “another” added. A Date or Set mismatch has the same problem. The diagnostic should show the differing value or entry.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: diagnostics only walk enumerable fields
- confidence: sure

## A seek during frame work leaves discarded frames in the replay timeline
- where: src/engine/mix/debug/driver-run.ts:68 (run.frame)
- scenario: A 240-frame scene loops its score once at frame 220 by seeking to frame 10 and writing rate 1, as documented for looping a score. The seek cuts the intervening frame records, but the runner samples the clock and drive before the host frame callback and never checks the resulting landing. Frame 60 remains in the selected stretch and is picked for the seek check, which attempts to seek to a discarded frame instead of checking the surviving stretch.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/driver-run.ts
- size: design
- cause: timeline sampled before host frame work
- confidence: sure

## Rebase can insert an emission that rolls out before the next comparison
- where: src/engine/mix/debug/drivercheck.ts:236 (checks)
- scenario: A scene declares output: 'log' for a rolling log with room for the latest event, as the driver guide allows. Its driver incorrectly emits an event on the non-advancing sync after a long host gap, then emits the correct event on the next advancing sync. The first sync is skipped and the next emission overwrites the bad entry before comparison. The earlier ruling's next-frame detection holds for a growing log, but this documented rolling log has already dropped the extra emission.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: frame-output exception applied to rolling logs
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 9 findings, files read: 5 -->
