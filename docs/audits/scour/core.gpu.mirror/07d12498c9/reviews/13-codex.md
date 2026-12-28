## A failed fold can leave a detached mirror watching a motion patch after close
- where: src/gpu/mirror.ts:185 (Mirror.prepare)
- scenario: Cue one tween patch on two GPU voices in the same mix, register the same subject, and schedule a retarget whose duration callback throws during the first voice's preparation. The mirror manager detaches the first mirror when it constructs the second, but still prepares both. The first retakes the watch and then throws before the second prepares. Closing the mix now detaches only the tracked second mirror. A host retaining the tween also retains the first mirror and its registered subjects through the watch. Closing should release the watch even after the failed fold.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: design
- cause: detached mirror can reacquire an untracked watch
- confidence: sure

## Rounding the clock and release separately delays a step in a tween
- where: src/gpu/mirror.ts:253 (Mirror.prepare)
- scenario: Anchor a tween at voice time 0, start it at value 0, and retarget it to 100 at 16000 ms with a duration of 100.5 ms and `ease: { steps: 5 }`. At 16020.1001 ms the CPU has passed the first 20.1 ms step and returns 20. No anchor move has happened yet. The packed clock rounds to 16020.099609375, and the shader subtracts the packed release of 16000, placing the tween before the step and returning 0.
- evidence: read
- severity: medium
- fix: src/gpu/anchors.ts, src/gpu/run-row.ts, src/gpu/runners/motion.ts, src/gpu/wgsl/closed.ts
- size: design
- cause: step boundary tested after rounding absolute offsets to single floats
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 2 findings, files read: 5 -->
