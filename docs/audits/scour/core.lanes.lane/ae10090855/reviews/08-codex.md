## A same-frame refill can replace an already probed tween sample
- where: src/engine/lanes/lane.ts:338 (Lane.fix)
- scenario: Cue a tween from 0 to 100 over 400 ms on a sum channel, with two subjects staggered by 0 and 20 ms. Use a custom easing that reads a separate mix to select between linear and quadratic easing. Probe both subjects on successive frames until the tween is sampled bare, then probe both at 100 ms with the selector set to linear. The two delays leave the easing memo at the second subject's progress. Switch the selector to quadratic and change the tween handle's weight from 1 to 0.5 without advancing the tween mix. When the first subject is probed again, the refill calls Lane.fix to recover its previous sample, but unbareLane re-runs the easing with the new selector. The pose uses 3.125 instead of applying the new weight to the previously read sample of 25 to get 12.5.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/engine/lanes/crowd/bare.ts
- size: design
- cause: bare sample recovery re-evaluates a user callback
- confidence: likely

## Files read

src/engine/lanes/lane.ts

<!-- done: 1 findings, files read: 1 -->
