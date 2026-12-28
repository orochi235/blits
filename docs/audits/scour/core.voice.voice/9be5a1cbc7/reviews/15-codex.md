## Seeking back keeps the stateful fade timing from a later frame
- where: src/engine/voice/voice.ts:660 (Voice.take)
- scenario: In the `it.fails` case in `test/engine/history/seek/seek.test.ts`, cue a patch with a 300 ms fade-in, seek its handle at 100 ms, and let the patch first call `setting.keep` once its elapsed time exceeds 250 ms. Seek the mix back to 150 ms and advance to 200 ms. The restored voice still has `keeping = true`, so its fade counts from the rebuilding seek and yields a different gain from straight play at 200 ms.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/weigh.ts, src/engine/voice/gone/revive.ts, src/engine/history/seek/seek.ts, src/engine/history/census.ts
- size: design
- cause: the first stateful frame is missing from the recorded controls
- confidence: sure

## A historical voice retains stagger bounds from subjects met later
- where: src/engine/voice/voice.ts:660 (Voice.take)
- scenario: In the paged motion scenario in `test/values/motion/motion-edges.test.ts`, let a later subject extend the longest stagger, then prepare and seek to an earlier frame. The restored voice still uses the later `latest` in its completion edge, so `mix.inert` waits for a subject that had yet to be met at the restored frame. Straight play at that frame is already inert.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/gone/revive.ts, src/engine/history/census.ts
- size: design
- cause: observed stagger bounds are missing from the temporal restore
- confidence: sure

## Waking a fade rewrites its earlier history entry
- where: src/engine/voice/voice.ts:1089 (Voice.note)
- scenario: With tape history, cue a finite patch with `freeze: 'after'`, play it to rest, and read `mix.inert`. Call `h.fade({ over: 200 })` in that sleeping frame and sync to wake it. Seek back to the frame containing the fade, set the handle weight to 0.8 to branch the tape, and sync at a different mix time. The saved controls reference the ramp the first wake mutated in place, so `changedAsleep` no longer sees a pending fade and the replay uses the original wake time. On the new branch the fade should start at the new wake.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: function
- cause: the history entry shares a ramp whose wake fields are mutable
- confidence: sure

## Fading a waiting child can reveal a pose before its start
- where: src/engine/voice/voice.ts:980 (Voice.unstarted)
- scenario: In the paused-owner setup in `test/engine/marks/scored.test.ts`, the owner's clock reads 200 at mix time 250, and the child anchored to the announcement at 400 has local start 200 and absolute start floor 400. Use a child patch with a nonzero first pose and no `freeze: 'before'`, and call `child.fade({ over: 100 })` at 250. Once `state` changes from pending to fading, `unstarted` compares only the local clock to the start. It returns false and the fold can show the first pose during the fade. The child should remain invisible before 400.
- evidence: read
- severity: medium
- size: line
- cause: the fading-state predicate omits the start floor
- confidence: sure

## Files read

src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 1 -->
