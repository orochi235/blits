## A blend that throws after starting a follower can never settle
- where: src/engine/mix/signals/blend.ts:300 (blended)
- scenario: On a non-history mix with lanes disabled, use `peak(slew(level(1), { from: 0, riseMs: 100 }), other)` as the selector, where `other` is an `input` that has reported with `touch()`, throws once, and otherwise returns 0. Catch the error and retry the probe. The selector has kept the follower's moving flag, but the throwing sample skips the update to the blend's moving count. When the follower reaches 1, it decrements the count to −1. The idle check requires exactly zero, so frozen blend members keep an otherwise settled mix running.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts, src/engine/mix/signals/follow.ts
- size: function
- cause: follower flag and blend count commit on different paths
- confidence: sure

## An outstanding current-time projection loses the selector sample it was made to reuse
- where: src/engine/mix/signals/blend.ts:129 (ownBlend)
- scenario: Probe a subject in a blend whose selector uses setting.keep, create a projection at the current mix time, and leave the projection unread. Sync and probe the same subject live one frame later. On the projection's first probe, the lazy lookup sees the newer frame in the same live cell and rejects it. The projection calls the selector again instead of returning the already sampled value from its frame. A selector that increments a kept counter on every call is a concrete case where this extra call matters.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts
- size: design
- cause: projection lazily reads an overwritten live cache cell
- confidence: sure

## A blend selector can take over state that a member patch keeps under the same owner
- where: src/engine/mix/signals/blend.ts:400 (putKeeps)
- scenario: Reuse a helper that calls setting.keep under a stable owner key in a selector and in a member patch. For example, let the helper increment a counter, use that count as a member's output, and scale it to 0–1 for the selector. A member gets the selector's counter in its own record, so running its patch advances the selector and edits what the other members see. The selector's once-per-blend state and the patch's per-voice state are supposed to advance independently.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts, src/engine/voice/setting.ts
- size: design
- cause: selector and patch keep entries use the same owner namespace
- confidence: sure

## A follower spends time from before a seek on the first new input after it
- where: src/engine/mix/signals/follow.ts:70 (gapOf)
- scenario: Use the default history copy interval, play a slew or lag with a steady level, and seek back to a frame between copies. Without probing at the landing, change the level and sync one frame. The follower takes the new input over the elapsed time since the restored copy instead of only the frame since the seek. The between-copies cases in test/follower-seek.test.ts exercise this sequence, and docs/TODO.md records the measured discrepancy.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/history.ts
- size: design
- cause: restored follower has no input transitions between saved copies
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 4 findings, files read: 4 -->
