## The pace log grows indefinitely while a paused transport is repeatedly rebased
- where: src/engine/time/transport/pace.ts:178 (Pace.hold)
- scenario: Use a taped transport with a finite positive history window, pause at mix time 100, and repeatedly rebase and resume syncing as a host does on blur and resume. Each rebase appends two clocks at mix time 100. Ordinary syncs between rebases advance host time and let old held frames expire, but the pace cutoff remains 100 minus the history window and never sheds those clocks. A long paused session retains clocks for frames it can no longer seek.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/paging.ts
- size: design
- cause: clock retention follows mix time only
- confidence: sure

## A bare transport seek retroactively moves already announced marks
- where: src/engine/time/transport/pace.ts:195 (Pace.hold)
- scenario: Sync a bare transport to host time 100, announce a named-score mark at host time 90, then seek to mix time 200. Join a mix, cue a voice anchored to that announcement, and sync at 101. The seek replaced the only clock, so anchor resolution reads host time 90 as mix time 190. The voice starts as though 11 ms have elapsed since the mark, although 111 ms have elapsed in mix time since the original mark at 90.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: jump replaces the clock still used by earlier marks
- confidence: sure

## The bare reverse clock can return a past timestamp for a future mix time
- where: src/engine/time/transport/pace.ts:96 (Pace.timeOf)
- scenario: On a bare transport, sync at 100, set rate to -1 and ramp to +1 over 100 ms. Sync at 175, when the mix reads 81.25 and is moving forward. Ask when(90). The pace inverts the ramp from its original anchor and returns about 111.27, from the downward leg. Mix time 90 is ahead of the current clock and will next be read at about 188.73. At steady reverse there is an analogous mismatch at the current position: after syncing 100, setting rate -1 and syncing 110, when(90) returns 100, where time(100) reads 100.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: unsigned inverse starts at the stored anchor instead of the current leg
- confidence: sure

## An owned voice's sleeping clock edit takes effect too early when its owner runs back
- where: src/engine/time/transport/doze.ts:67 (wakeVoice)
- scenario: Let a blend's motion child settle and read the mix as inert while the blend's own clock can still advance. Change the child's rate through its handle, then wake the mix at a later owner time. The child clock's anchor moves to the wake time but its explicit clockSince boundary stays at the sleeping write's owner time. When the blend runs back through the interval from wake to write, owned-clock lookup still picks the edited clock. It should restore the previous child clock as soon as it crosses the wake boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake moves the rate anchor without moving the owned clock boundary
- confidence: likely

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/pace.ts

<!-- done: 4 findings, files read: 3 -->
