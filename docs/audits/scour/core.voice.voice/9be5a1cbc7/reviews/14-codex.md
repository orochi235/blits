## The runtime write check misses stray symbol keys in the first delta

- where: src/engine/voice/voice.ts:1202 (checkWrites)
- scenario: Cue a function patch that declares a string channel and returns that channel alongside an enumerable symbol property, as in the stray-symbol case in test/values/motion/testing-runs.test.ts. The first contribution drops the symbol without the documented warning because the string-only iteration never sees it. The runtime diagnostic should name the undeclared key.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts
- size: function
- cause: string-only property enumeration
- confidence: sure

## A pending child can show through a fade before its anchored start

- where: src/engine/voice/voice.ts:980 (unstarted)
- scenario: Pause an owner at rate 0 and anchor a child with no before freeze to the future start mark of a separate voice. The anchor puts the child at the owner's current reading and records the future mix time in startFloor. Fade the child while it is waiting, with enough fade time to take a probe before the mark. The fading path checks only the owner's reading, so the child shows its first sample even though the start floor has not passed. It should contribute nothing while still waiting.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: fading start check omits the absolute start floor
- confidence: sure

## Seeking back can freeze an owner that live playback keeps active

- where: src/engine/voice/voice.ts:935 (stateAt)
- scenario: In a history mix, cue a forward owner with freeze before, a 100 ms child starting at owner time -300, and another child waiting at 500. Sync so the first child finishes and stays quiet, then reverse the owner and sync to owner time -10. The first child's elapsed time is 290 and decreasing, so live playback keeps the owner live while the child approaches its end from above. Advance and seek back to the frame at -10. State restoration uses plays alone and reports the owner frozen even though the same child is poised to return. The restored handle should report the live state that frame had.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: line
- cause: state restoration omits quiet children returning toward their passes
- confidence: sure

## Files read

src/engine/voice/voice.ts

<!-- done: 3 findings, files read: 1 -->
