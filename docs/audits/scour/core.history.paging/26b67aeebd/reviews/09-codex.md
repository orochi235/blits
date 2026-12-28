## Paging can freeze a future announcement at an elapsed time the clock has never reached
- where: src/engine/history/paging.ts:209 (pageTransport)
- scenario: With a tape, store, and history.ms of 100, play at rate 1 to host and mix time 1000. Announce a mark for host time 1500, then use Mix.call to record a ramp to rate -1 over 200 ms. Sync at 1010, while the ramp is still playing forward. Extrapolating the ramp to 1500 gives mix time 700, below the memory reach. The pager treats that future mark as old and fixes its mix time to 700. The live resolver normally treats a mark beyond the end of this reversing ramp as unreachable. If the host instead sets rate back to 1 before the turn, the mark should move to the time that clock reads at 1500, but markAt returns the archived 700 first.
- evidence: read
- severity: medium
- size: function
- cause: future clock extrapolation treated as a historical reading
- confidence: sure

## The first scoped probe of a frame can overwrite the host baseline for other subjects
- where: src/engine/history/host-touches.ts:61 (recordHostTouch)
- scenario: Use a patch with reads: ['x'] and recorded inputs. Probe with host.x = 0 in one frame. After the next sync and before any probe, temporarily set host.x = 1, touch only subject A, and probe A. Restore host.x = 0 and probe B for the first time in that frame. Live A reads 1 and live B reads 0. The scoped snapshot read for A also supplies the frame's first mix-wide host log entry, and recordHost skips B because the frame has already been logged. Project that frame after another sync and B reads 1 from the mix-wide entry.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: scoped refresh is reused as the mix-wide baseline
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts
<!-- done: 2 findings, files read: 7 -->
