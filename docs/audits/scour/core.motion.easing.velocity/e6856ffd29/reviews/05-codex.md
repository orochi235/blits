## A backward staggered subject disappears from handle reads once it passes its first frame
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: Extend the backward-stagger test in test/values/motion/easing/velocity.test.ts by one frame. At host time 350, subject A is 50 ms before its staggered start and subject B is still playing at 50 ms. A has already been met, and freeze: 'before' still shows its first frame. The untimed handle read returns undefined because frameOf discards negative elapsed time before fnRead can apply shownAt. An explicit read at -50 returns A's first value and zero velocity.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: the current-frame lookup drops a met subject's held time before the freeze is applied
- confidence: sure

## A backward remap jump lends the velocity from the wrong source time
- where: src/values/motion/easing/velocity.ts:194 (fnRead)
- scenario: Read a backward 1000 ms voice at 500 ms with a remap curve whose linear stops are [[0, 0], [0.25, 0.5], [0.75, 0.5], [1, 1]]. For a patch that writes x = 100 * phase² and returns velocity 200 * phase, the value correctly shows x = 56.25. The remap leaves that point backward on the line from phase 0.25 with slope 0.5, so the velocity should be 25 in voice time. fnRead combines the backward slope with the displayed phase 0.75 and reports 75. A replacement takes the same wrong speed with the clock's negative sign.
- evidence: read
- severity: medium
- size: function
- cause: velocity uses the displayed setting at interior jumps even when the slope uses the departing side
- confidence: sure

## Distinct waves with inherited options reuse the first patch's snapshot
- where: src/values/motion/easing/wave.ts:151 (wavePlanOf)
- scenario: Make a square-wave copy whose own wave field uses a shared options object with depth x = 2. Make two independently cueable variants with that copy as their prototype, each with its own duration and with wave inherited. Cue the first variant, edit the shared options' depth to 5, and cue the second. Both play at depth 2 because holderOf sends both to the cache entry on their prototype. The per-patch snapshot rule in docs/decisions.md gives the second variant depth 5.
- evidence: read
- severity: low
- size: function
- cause: the options field's owner is used as the cache key for distinct patches
- confidence: sure

## A backward square wave takes the wrong side of a jump at 800 ms
- where: src/values/motion/easing/wave.ts:86 (cycleAt)
- scenario: Play a 1000 ms square wave with cycles -1, starting phase 0.3, and depth 1. At 800 ms the cycle position is now half a cycle modulo one, where waveAt returns -1. Wrapping travel first computes 0.19999999999999996 and adding the start gives 0.49999999999999994. The voice emits +1 at the jump.
- evidence: read
- severity: low
- size: function
- cause: wrapping the negative travel before adding the start moves an ordinary jump boundary
- confidence: sure

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 4 findings, files read: 3 -->
