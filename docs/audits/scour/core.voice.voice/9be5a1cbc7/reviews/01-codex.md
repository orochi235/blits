## Nested keep initializers restore one another's state from a history store
- where: src/engine/voice/setting.ts:20 (keeping)
- scenario: A patch calls `keep(A, () => { keep(B, makeB); return makeA(); })` on a new subject. The map inserts B before A, so a stored record contains B's value first. On loading that record for the same patch, the first call for A consumes B's value and skips its initializer. A can receive a value of the wrong type even though the patch runs the same code.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: persistence assumes insertion order matches call entry order
- confidence: sure

## History restores reverse-frozen voices as live
- where: src/engine/voice/voice.ts:728 (Voice.stateAt)
- scenario: Cue a finite voice at rate -1 with `freeze: 'before'` and advance past the start of its first pass. Live playback enters `frozen`. Seek back to the exact recorded frame during that freeze. The restored state is `live` because stateAt only recognizes the freeze at the end of the passes. The handle reports a different state for the same frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: state reconstruction omits the reverse freeze
- confidence: sure

## Restoring a span child's controls leaves its future skip flag in effect
- where: src/engine/voice/voice.ts:529 (Voice.take)
- scenario: A span fit leaves time for a child, then a tighter fit skips that child. Seek to a frame before the tighter fit and fade the restored child out while its siblings still have time to play. The child regains its earlier clock but still has `skipped === true`, so retirement suppresses the refit that would normally let the remaining siblings use its time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: control snapshots omit the active clock's skip flag
- confidence: sure

## Pausing at the start edge wakes a child that has already faded out
- where: src/engine/voice/voice.ts:748 (Voice.quietAt)
- scenario: Under history, let an owned child run backwards to elapsed 0 and finish its zero-duration fade on that exact frame. Set its rate to 0 at the edge and sync again. Its clock is still at 0, but quietAt treats the absence of backward motion as reentry and the frame calls rouse, clearing the fade and showing the child again while it is paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the start-edge test conflates paused and forward motion
- confidence: sure

## A reversing ramp shows a voice before it reaches its passes
- where: src/engine/voice/voice.ts:811 (Voice.hidesPast)
- scenario: Cue a 100 ms voice at rate -1 with `seek: 200` and no freeze. At first it contributes nothing because it is running backward toward its last pass. Ramp its rate to +1 over 100 ms. On a probe 10 ms into the ramp it is still running backward and still above 100 ms, but backsWith classifies the entire sign-changing ramp as neither backward nor forward. shownAt then hands the out-of-range time to the fold and the voice can contribute before it reaches its passes.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/values/motion/easing/velocity.ts
- size: function
- cause: visibility uses ramp endpoints instead of the rate at the probe time
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 5 findings, files read: 2 -->
