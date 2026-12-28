## Retiring the last-cued mix loses the clock of a motion still playing elsewhere
- where: src/values/motion/motions.ts:333 (frame)
- scenario: Cue one scalar tween on two mixes with compatible channels. Probe the first mix to number its subject, then retire the second mix's voice while the first voice keeps playing. Retirement clears the patch's clock and only looks for a replacement voice on the second mix. The first subject's untimed read now returns undefined even while the first mix continues to sample its run.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: one clock pointer with a fallback limited to the retiring mix
- confidence: sure

## Long-lived patches accumulate owner records for mixes that no longer play them
- where: src/values/motion/motions.ts:598 (playOn)
- scenario: Reuse a spring as a preset across successive short-lived mixes, retiring each voice before creating the next mix. Only call cue and sample on the patch. Each cue adds an owner record to players, and neither retirement nor a later cue removes it. The weak mix reference lets the mix go, but the patch retains the wrapper and scans an ever-growing list on each cue.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/history/seek/seek.ts
- size: function
- cause: stale owner records are removed only on a patch write
- confidence: sure

## A tween read applies its first jump before the stretch starts
- where: src/values/motion/motions.ts:817 (read)
- scenario: Probe a tween from 0 to 100 with `ease: { steps: 4, jump: 'start' }`, then read it at explicit voice time -1. The read clamps progress to zero and applies the first step, returning 25. The held position before release should be 0, with the jump to 25 at voice time 0. The earlier-stretch branch also evaluates before checking the release time.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/closed.ts, src/values/motion/easing/tweened.ts
- size: function
- cause: progress before release is treated as progress at release
- confidence: sure

## Patch and handle reads disagree at an easing corner on a reversing voice
- where: src/values/motion/motions.ts:810 (read)
- scenario: Cue a 100 ms tween from 0 to 100 with `ease: { linear: [0, [0.25, 0.5], 1] }` and read at voice time 50 while the voice is running backward. The handle picks the slope of the segment it will traverse next, 500 units per second in voice time. A direct patch read at the same voice time uses the default forward side and returns 1500. If a callback makes the direct read inside another handle's read, it instead inherits that other voice's side.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts, src/engine/voice/stagger/strays.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: easing side is supplied only by the handle's ambient context
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 4 findings, files read: 1 -->
