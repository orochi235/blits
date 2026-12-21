## A lane keeps a motion patch's number for a subject after the patch has given that number up, so it plays another subject's motion
- where: src/engine/lanes/lane.ts:342 (Lane.numbered, with the `Row.MSLOT` it pairs with)
- scenario: Two voices share one motion patch: `const t = tween('x', { from: s => s.start, to: s => s.start + 1, ms: 1000 })`, cued over every subject as `h1 = m.cue({ patch: t })` and `h2 = m.cue({ patch: t })`. Subjects `a` (start 10) and `b` (start 50) are probed for a few frames, so `h1`'s lane stores `MSLOT` 0 for `a`. Then `h2.fade({ subject: a, over: 0 })` runs. `h2` was cued last, so it owns the patch: `part` calls `motion.release(a)`, which frees number 0, but only `h2`'s lane position is removed. A new subject `c` (start 100) is probed and takes number 0. From the next fill `h1`'s lane samples number 0 for `a`, so `a` gets `c`'s motion (about 100) instead of its own (10 to 11). Retargets through `t.to(a, …)` go to `a`'s new number and never reach that lane. The same happens with one patch cued on two mixes when the mix that cued last calls `drop(a)` and the other still plays `a`. Even before the number is reused, the lane plays the released run on, where the general path starts `a` afresh.
- evidence: read. `Motions.release` (src/engine/voice/gone/lives.ts:88) reaches `Motions.forget` (src/values/motion/motions.ts:819), which bumps `freed` but does not tell the lanes (`notifyLanes` is called only from `flag` and `write`). `runMotion` and `move` (src/engine/lanes/crowd/sample.ts:134, 266) trust any `MSLOT >= 0`, and a lane records no `freed`. The general path handles this case: `moved` (src/engine/lanes/keys/moved.ts:39) asks for the number again when `rec.freed !== run.freed`. test/engine/lanes/keys/moved.test.ts covers the two-mix case, but only with `lanes: false`.
- severity: medium
- fix: src/engine/lanes/lane.ts, src/engine/lanes/crowd/sample.ts, src/values/motion/motions.ts
- size: function
- cause: stale motion number, `freed` not checked on lanes
- confidence: likely

## Files read

src/engine/lanes/lane.ts

<!-- done: 1 findings, files read: 1 -->
