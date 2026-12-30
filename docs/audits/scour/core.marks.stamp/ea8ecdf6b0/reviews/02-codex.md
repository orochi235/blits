## Timing can return a stretch whose end precedes its beginning after a rewind
- where: src/engine/marks/timing.ts:301 (work)
- scenario: Start a 150 ms voice at mix time 0, sync at host 0, 100 and 200, then set a taped clock's rate to -1 and sync at host 300. The voice is live again at mix time 100. Its mix-time stretch is [0, 150]. The start uses the moved offset and stamps to host 200, while the end falls back to its original playback at host 150. Timing returns a stretch with from 200 and to 150 instead of a valid host-time extent. A named subject's stretch uses the same endpoint conversion.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: independent mark dating applied to interval boundaries
- confidence: sure

## Pending timing uses the current mix rate for a voice that opens after a ramp
- where: src/engine/marks/timing.ts:104 (work)
- scenario: Sync a mix at 0, ramp its rate from 1 to 3 over 100 host ms, and ask timing for an ordinary finite voice scheduled to start at mix time 500. Timing passes the opening to paceAt, but for a pending voice that helper multiplies by the mix's current rate and treats its current ramp as bending the pass. It reports rate 1 and an undefined pass. The voice opens after the ramp, so the documented opening rate is 3 and a 300 ms pass takes 100 host ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: mix pace sampled at query time instead of opening
- confidence: sure

## The debugger misplaces an announcement backdated into an active reverse drive
- where: src/engine/marks/within.ts:36 (marksWithin)
- scenario: Sync a taped transport at host 1000 with mix time 1000, set rate to -1, and sync at host 1300, where mix time is 700. Announce a mark explicitly at host 1200. The announcement stores 600 after subtracting the current offset, and marks reports host 1200. The debugger compares the stored 600 with the drive's starting position 1000 and plots mix time 600 using the pre-drive pace. The drive actually read mix time 800 at that host timestamp, so a debugger query for 790 through 810 misses the mark.
- evidence: read
- severity: medium
- fix: src/engine/marks/within.ts
- size: function
- cause: drive selection compares a shifted host coordinate with the drive origin
- confidence: likely

## Files read

src/engine/marks/listed.ts
src/engine/marks/stamp.ts
src/engine/marks/timing.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 4 -->
