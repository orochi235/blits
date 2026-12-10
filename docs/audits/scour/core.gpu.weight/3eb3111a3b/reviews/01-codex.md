## Finished voices can retain their GPU weight arrays while the scene is idle
- where: src/gpu/reads.ts:230 (Reads.read)
- scenario: Replace a batch of finished per-subject-weighted voices with an equally sized batch of held poses, with history off. The first fold of the new batch compares equal map sizes, skips pruning, and retains the old voices and their per-subject arrays. If the replacement poses stay at rest and the host draws through `channel()`, the standing fold can be reused indefinitely and the finished batch stays retained.
- evidence: read
- severity: low
- fix: src/gpu/reads.ts
- size: line
- cause: pruning compares counts instead of checking membership
- confidence: likely

## Paged histories keep a meeting for every fold in memory
- where: src/gpu/met.ts:119 (Met.mark)
- scenario: Keep a looping GPU voice registered with a paged history and draw each frame. Even after old frames have been paged out, every distinct fold sequence adds a Meeting to the live voice's array because `first()` always supplies 0 for a pager. Memory grows with run time for a fixed scene. Consecutive folds without a subject or cue change could be represented without a per-frame allocation.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: design
- cause: append-only in-memory meeting log for paged history
- confidence: sure

## GPU weight timing skips CPU probes after a wholly refused fold
- where: src/gpu/reads.ts:220 (Reads.read)
- scenario: Submit a fold at 40 ms for a shader voice weighted by `(_, s) => s.dt / 100`. At 60 ms add enough distinct active roles to exceed the table's eight-role limit and probe on the CPU after the channel returns null. End those extra voices before the 80 ms fold. That fold gives the signal 40 ms instead of 20 ms because the refused dispatch never calls `commit`, leaving the shader voice active and bypassing `resume`. A CPU probe of a dropped subject between successful GPU folds is skipped for the same reason: `drop` resets its clocks but leaves the active flag set.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts, src/gpu/side.ts
- size: design
- cause: last successful fold membership is used as proof that no CPU probe intervened
- confidence: sure

## An existing CPU record misses later GPU samples when a channel falls back
- where: src/gpu/met.ts:73 (Met.sample hook)
- scenario: With lanes off, probe a shader voice at 20 ms while its first kernel compiles, then fold it on the GPU at 40 and 60 ms. At 80 ms cue a CPU-only patch on the same channel and fall back to `probe`. The existing CPU record bypasses the GPU sample hook, so a signal reading `s.dt / 100` gets 60 ms instead of the 20 ms since the last submitted fold. The handoff works only for a subject with no CPU record.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: committed GPU timing is consulted only when creating a subject record
- confidence: sure

## Seeking back across a drop loses the subject's pre-drop GPU weight clock
- where: src/gpu/reads.ts:171 (Reads.drop)
- scenario: Fold a looping shader with weight `(_, s) => s.dt / 100` at 20 and 40 ms, drop its registered subject at 50 ms, and fold again at 60 ms. Seek back to 45 ms. The drop reset the subject's GPU timing to NaN and the next fold replaced it with its origin at 0. The backward seek leaves that 0 intact, so the signal receives 45 ms. A continuously probed CPU record restored from before the drop has its step at 20 ms and receives 25 ms.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts, src/gpu/met.ts
- size: design
- cause: drop overwrites weight timing without a history entry
- confidence: likely

## Files read

src/gpu/met.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/unread.ts
src/gpu/weight.ts

<!-- done: 5 findings, files read: 6 -->
