## Projecting the current time reruns a sampler that already produced the frame
- where: src/engine/history/tape/copy.ts:237 (carry)
- scenario: Cue a sampler whose `at` increments a counter from `setting.keep` and returns the count as x. Sync, probe once and get 1, then call `project(m.now).probe(subject)` in the same frame. Carry copies the counter already at 1 and clears the cached delta and probe time. The projection calls the sampler again and returns 2, while a second live probe reuses the cached delta and returns 1. The current-time projection should reproduce that live read.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: same-frame ahead copies discard the sampled delta while retaining its post-sample state
- confidence: sure

## Assessment marks a saved historical delta held for host fields it never reads
- where: src/engine/history/tape/doubt.ts:110 (doubtOf)
- scenario: Enable `history: { ms: 1000, every: 0 }` without `inputs`. Cue a constant-weight sampler with a declared host field whose `at` updates a counter via `setting.keep` and returns the counter plus that host field. Probe, then advance and change the field. Project the earlier numbered frame. The kept-state snapshot includes the emitted delta and contribution returns it directly, so the channel has the exact original value. Assessment still reports held because no host snapshot exists, even though replay never computes that delta from the host.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts
- size: function
- cause: confidence checks ignore exact-frame reuse of a saved contribution
- confidence: sure

## Assessment calls a capped read-ahead follower exact
- where: src/engine/history/tape/doubt.ts:118 (doubtOf)
- scenario: Use a constant numeric contribution weighted by `slew(() => 1, { from: 0, riseMs: 100 })` with `maxDt: 20`. Probe at 0, then project 100 ms ahead with no marks between. The projected follower advances by 20 ms and reaches 0.2, while five live reads 20 ms apart would take it to 1. Assessment reports exact because the kept follower state only counts toward stepped on backward reads. The capped gap should report stepped.
- evidence: read
- severity: medium
- size: function
- cause: kept-state uncertainty excludes capped ahead steps
- confidence: sure

## A taped cue cannot anchor to a voice that ended before the read-ahead starts
- where: src/engine/history/tape/copy.ts:33 (copyAhead)
- scenario: Under tape history, let a short named voice end, then record a continuing voice anchored after the short voice's end. Seek to a frame between the end and that cue, then project past the cue. Live replay can resolve the anchor against the ended voice in `gone`. The projection copies neither `gone` nor departure marks, so the replayed cue's anchor has no match and the voice stays pending.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: read-ahead copies omit the retained marks of departed voices
- confidence: sure

## Read-ahead merges separate recorded frames while the mix clock is paused
- where: src/engine/history/tape/ahead.ts:161 (playTo)
- scenario: While the rate is zero, make an early taped announcement in each of two successive host frames at the same mix time and probe a continuing voice in each frame. Use a clock-independent weight signal that advances a counter in `setting.keep` every time the frame reads it. Resume, seek back to before the pause, and project to a time after it. Replay knows the two announcements came from different frame sequences, but only stops between them for a resting fade. With a carrying signal and no resting fade, the projection warms one stage for both frames and misses a signal update.
- evidence: read
- severity: medium
- size: function
- cause: the same-time replay stop only checks for resting fades
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 5 findings, files read: 5 -->
