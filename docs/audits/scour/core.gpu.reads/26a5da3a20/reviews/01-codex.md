## Seeking into the gap after a subject drop carries a clock from its next life
- where: src/gpu/reads.ts:153 (Reads.back)
- scenario: In a taped GPU mix, fold a long-running voice with a weight signal that uses `dt` at 20 and 40 ms, drop the registered subject at 50 ms, and fold it again at 60 and 70 ms. Seek to a kept frame at 55 ms, where the subject had yet to be sampled again. The drop snapshot is at or before the destination so the rewind skips it, then clamps the newer life's step from 60 to 55. The next GPU read at 55 gets `dt = 0`. The subject should read as newly met and count from the voice's origin, as on the first fold after the drop.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: design
- cause: the held clock has no subject-life boundary for rewind
- confidence: sure

## GPU reads count a skipped CPU lane fill as a sample
- where: src/gpu/reads.ts:385 (Reads.resume)
- scenario: Cue a GPU-compatible keys voice with a per-subject weight of `(_, s) => Math.min(1, s.dt / 100)`. Pull two subjects on the CPU at 20 ms, then at 30 ms probe only the second subject while the lane fills both. Start folding both on the GPU at 40 ms. The first subject's CPU record has a provisional probe at 30 ms and a real sample at 20 ms. Reads.resume imports 30 ms and the GPU weight comes out 0.1 instead of 0.2 for the first subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts
- size: function
- cause: clock handoff ignores the lane's provisional sample flag
- confidence: sure

## Reading GPU output from an earlier seek listener can cache the pre-rewind clock
- where: src/gpu/reads.ts:143 (Reads.follow)
- scenario: Register a transport onSeek listener that requests a GPU channel. Fold a dt-weighted voice at 20 and 40 ms, drop a subject at 50 ms, fold it again at 60 ms, then seek to 45 ms. The transport listener runs before the mix listener that restores the drop snapshot. It submits a fold from the new subject life's origin and caches it for the sought frame. The later clock restore does not invalidate that output. The first and subsequent channel reads at the destination should use the restored pre-drop step at 20 ms.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/engine/history/tape/onseek.ts
- size: design
- cause: internal clock restoration runs in the public seek listener queue
- confidence: sure

## Paged history keeps old GPU drop clocks in memory
- where: src/gpu/reads.ts:294 (Reads.read)
- scenario: On a mix with a history store and a long-running GPU voice, repeatedly drop and refold a registered subject on separate kept frames. Once those frames page out, their drop clock snapshots remain in Reads.drops. The in-memory sweep treats any pair before the oldest resident frame as potentially reachable, and the read-time pruning is disabled for paged mixes. The arrays keep growing for the lifetime of the voice instead of older snapshots moving to the store under the GPU drop timing decision in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/seek/store.ts
- size: design
- cause: drop clocks are kept only in the resident sidecar
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 4 findings, files read: 4 -->
