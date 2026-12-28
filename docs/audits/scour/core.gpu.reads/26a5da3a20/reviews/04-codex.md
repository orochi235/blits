## Paged GPU history keeps old subject-drop clocks in RAM indefinitely
- where: src/gpu/reads.ts:294 (Reads.read)
- scenario: Run a long-lived shader voice with a per-subject weight that uses dt. Enable a history store, keep one subject registered, and drop and fold it again at distinct mix times, as a host reusing a subject can do. Each drop saves a clock snapshot. As the store takes old frames out of RAM, read disables age-based pruning and sweepDrops treats intervals before the oldest RAM frame as potentially seekable. The snapshots accumulate in RAM for the life of the voice. The old clocks should page out with the history that can reach them.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: design
- cause: drop snapshots are never paged
- confidence: sure

## A stand-in shader drops values inherited by its JS patch result
- where: src/gpu/hosted.ts:182 (Hosted.values)
- scenario: Use a shader writing x whose WGSL assigns 1 and whose JS at returns an instance of a class with a pure x getter returning 1. The result satisfies Partial<{ x: number }>, and the CPU fold reads x through ordinary property access. During compilation the stand-in skips x because it is inherited, so a sum channel stays at 0 until the real kernel is ready.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: own-property test differs from CPU property access
- confidence: sure

## A seek between grid ticks resets GPU callback dt to the cue origin
- where: src/gpu/reads.ts:145 (Reads.follow)
- scenario: Start a looping shader at 0 with a per-subject weight based on dt, grid 20, and seekable history. Fold at 60 and 80, then seek to 55 and read the GPU channel. The mix samples at 40. CPU restore clamps the old step from 60 to 40, giving dt 0, while the GPU seek listener clamps it to 55. stepFrom rejects 55 as future and uses the cue origin, giving dt 40.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rewind uses the seek time instead of the grid sample time
- confidence: sure

## GPU weight reads treat an unconsumed CPU lane fill as a probe
- where: src/gpu/reads.ts:385 (Reads.resume)
- scenario: With lanes enabled, use a keys voice whose weight scales with dt. Probe subjects A and B at 20, then let a CPU lane fill for A at 40 also sample B without probing B. Register B for a GPU fold at 60. Reads.resume imports B's provisional probe at 40 and hands its signal dt 20. The CPU would count from B's last actual probe at 20 and hand it dt 40.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts
- size: function
- cause: clock import ignores whether a lane sample was consumed
- confidence: likely

## A transport seek listener can fold GPU weights before their clocks rewind
- where: src/gpu/reads.ts:144 (Reads.follow)
- scenario: On a transport with seekable history, fold a looping shader with weight based on dt at times 60 and 80. Register a transport onSeek listener that reads its GPU channel, then seek back to 45. Transport listeners run before mix listeners, so the GPU fold runs with its old step at 60 and probe at 80. stepFrom falls back to the cue origin at 0 and the listener gets a fold using dt 45. A fold after clock restoration should use the step clamped to 45 and dt 0. The premature fold also commits its replacement clock before Reads.back runs.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/engine/history/tape/onseek.ts
- size: design
- cause: GPU clock restoration runs in a public listener after consumers can fold
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 5 findings, files read: 4 -->
