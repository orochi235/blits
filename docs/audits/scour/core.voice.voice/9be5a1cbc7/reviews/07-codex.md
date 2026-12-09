## Restoring an outer keep skips the nested keeps and shifts the saved values
- where: src/engine/voice/setting.ts:40 (keeping)
- scenario: A stateful patch calls `keep(outer, () => { keep(inner, () => ({ count: 0 })); return { ready: true }; })`, then calls `keep(third, () => [])`. A history store saves outer, inner and third in that order. On restore, the outer hit skips its initializer, so the third call takes the inner object and e.g. `push` throws. Each call should recover its own value.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: flat replay queue cannot represent initializer nesting
- confidence: sure

## A history restore gives a newly reached keep another owner's state
- where: src/engine/voice/setting.ts:40 (keeping)
- scenario: A patch keeps a trail array in its `at` after 200 ms and keeps a separate counter object in a branch first reached after 300 ms. A store snapshot after 200 ms has the trail in the restore queue. If the first post-restore sample jumps past 300 ms and the counter branch runs before the trail call, the counter receives the trail array and the trail starts fresh. Existing keeps should follow their owner and newly reached keeps should initialize.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: saved values matched by first access order
- confidence: sure

## Seeking back to a paused reverse freeze restores the voice as live
- where: src/engine/voice/voice.ts:776 (Voice.stateAt)
- scenario: With history enabled, cue a 100 ms patch at rate -1 with `freeze: 'before'`, sync past its beginning so the handle reports frozen, then set its rate to 0 and record another frame. The live move preserves the frozen state at that frame because the stopped clock is still at or before its start. Seek back to that frame and the handle reports live because the reconstructed heading is 0. It should report frozen as it did in the recorded frame.
- evidence: read
- severity: medium
- size: design
- cause: clock direction alone cannot reconstruct a paused frozen state
- confidence: sure

## Fixed-step elapsed and pass are computed using a clock that may not have been active
- where: src/engine/voice/setting.ts:141 (VoiceSetting.settle)
- scenario: Cue a stateful looping patch with 50 ms passes and 25 ms fixed steps. Probe at 0, sync to 50 without probing, set the handle rate to 2, then sync and probe at 75. The catch-up step stamped 25 should see elapsed 25 and pass 0, as it does when probed on time. Settling extrapolates the current clock anchored at 50 backward to the tick at 25, instead of using the rate-1 clock that ran then.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: deferred tick times use current controls for historical samples
- confidence: sure

## History freezes a reversing owner while it still holds a child
- where: src/engine/voice/voice.ts:777 (Voice.stateAt)
- scenario: With history, create an owner with `freeze: 'before'` and cue a child at the owner's start so it inherits the freeze. Play forward, reverse the owner, and sync past its start. The child freezes while remaining held, so the live move's `holds` check keeps the owner live. Seek back to that recorded frame and the owner is restored as frozen, because the reconstruction checks the reverse edge without accounting for the child it still holds.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: historical state omits the live owner hold check
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 5 findings, files read: 2 -->
