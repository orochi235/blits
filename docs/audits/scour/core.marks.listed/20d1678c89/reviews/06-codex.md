## A finished child reports the outgoing speed at a remap boundary
- where: src/engine/marks/course.ts:458 (paceAt)
- scenario: Give a forward-running owner a 500 ms ease-in remap of its children's 0–1000 ms window. Let a child finish exactly at child time 1000, then ask for its timing. The reported rate uses the average speed after the remap window, 2, although the child left at the incoming speed of the easing. The same boundary-side error affects a child leaving as a backward-running owner exits the remap window at its lower edge.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: remap slope samples the outgoing side on a historical departure
- confidence: sure

## Dropping a mix makes a pending mark appear beyond the reverse drive’s history floor
- where: src/engine/marks/stamp.ts:21 (reachOf)
- scenario: With tape history reaching to 0, sync to 100 while a voice is pending at mix time 300. Set the transport rate to -1 and immediately ramp it to +1 over 600 host ms. The drive reaches the history floor before it can turn forward, so live marks omits the pending start. Drop the mix before the next sync and ask its marks for the same broad host window. The stopped copy substitutes a floor of -Infinity, so the crossing calculation now predicts a start on the upswing even though the stopped mix never gets there and its plan at the drop did not include that crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stopped-drive mark dating discards the history floor
- confidence: sure

## Reverse playback can list a voice’s end before its start
- where: src/engine/marks/stamp.ts:37 (stampOf)
- scenario: With tape history and unit rate, play a voice from mix time 0 to 150 and sync at host 200. Set the rate to -1 and sync at host 300, leaving mix time at 100 and the clock offset at 200. The start at mix time 0 goes through hostOf and is listed at host 200. The same voice’s end at mix time 150 goes through playedStamp and is listed at host 150. Both were played on the drive’s original timeline, at host 0 and 150 respectively, so an all-window call should preserve their chronology.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: historical marks use different host offsets on either side of current mix time
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 5 -->
