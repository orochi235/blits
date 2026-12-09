## Followers leave their explicit starting value on the first read when the direction snaps
- where: src/engine/mix/signals/follow.ts:105 (slew), src/engine/mix/signals/follow.ts:159 (lag)
- scenario: Cue a voice with `slew(level(1), { from: 0 })` or the corresponding `lag` and probe with finite dt. Both allocate state at 0 and return 1 on that first sample because the default rise time is zero. The documented first sample is 0 when `from` is supplied and dt is finite.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/follow.ts
- size: function
- cause: immediate following takes precedence over first-sample initialization
- confidence: sure

## A follower can keep a paused mix awake after it returns to its input
- where: src/engine/mix/signals/signals.ts:77 (steadyAt)
- scenario: Pause a mix with `slew(level(0), { riseMs: 100 })` on a started voice. Set the level to 1 and sync and probe at the paused timestamp. The follower is still at 0 and records that timestamp in `movedAt`. Set the level back to 0 and keep syncing and probing. The follower is on its input in every subsequent frame, but `movedAt` still equals the paused timestamp and `inert` stays false indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts, src/engine/mix/signals/signals.ts
- size: design
- cause: follower activity is keyed by clock time instead of sample frame
- confidence: sure

## An atRest-only result survives a reported input change within the frame
- where: src/engine/mix/signals/rests.ts:34 (restsNow)
- scenario: With a started voice that contributes a non-rest value at weight 1, use `level(0)` for its weight. After sync, call `atRest(subject)` before any probe, on the general fold path. Set the level to 1 and ask `atRest(subject)` again before the next sync. The old rest stamp is reused even though the input changed and a fresh probe would contribute the voice. Only a result associated with a pose already given to the host should survive the input change.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: function
- cause: rest stamps do not distinguish a speculative fold from a host probe
- confidence: sure

## An unrelated input change advances a blend's stateful selector again in the same frame
- where: src/engine/mix/signals/blend.ts:149 (blended)
- scenario: With lanes disabled, use a blend selector that keeps a counter and returns `++n / 10`, as in the blend tests. Probe once, set an unrelated level used in another mix, and probe the first mix's same subject again without syncing it. The selector runs again and changes both shares. The blend's documented once-per-subject read should still apply because neither the frame nor any of its selector inputs changed.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts
- size: function
- cause: selector cache uses the global input revision for every selector
- confidence: sure

## A blend member taking over after a seek can resume an obsolete selector state
- where: src/engine/mix/signals/blend.ts:231 (shareKept)
- scenario: With lanes disabled and tape history, run a two-member blend whose selector increments a counter in `setting.keep`, using the pattern in blend.test.ts. Seek back to a frame with both members' snapshots, then probe and keep playing with the first member taking the reads. Retire the first member and probe the second alone. History restores separate copies of each member's kept entries, and the first member's subsequent increments never reach the second because propagation only runs when a new keep entry is made. The blend's next share can jump backward to the counter from the restored snapshot.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/history.ts
- size: design
- cause: per-voice history clones break shared selector state identity
- confidence: sure

## Lag skips its landing floor when the input moves at a paused timestamp
- where: src/engine/mix/signals/follow.ts:160 (lag)
- scenario: Let `lag(level(0.5), { riseMs: 200, floor: 0.05 })` settle and pause the mix. Set the level to 0.52 and keep syncing and probing. The unchanged timestamp takes the early return on every read, leaving the output at 0.5. A gap of 0.02 is already inside the configured floor, so the documented landing rule calls for 0.52.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/follow.ts
- size: function
- cause: duplicate-timestamp guard bypasses the landing check
- confidence: sure

## Files read

src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 6 findings, files read: 5 -->
