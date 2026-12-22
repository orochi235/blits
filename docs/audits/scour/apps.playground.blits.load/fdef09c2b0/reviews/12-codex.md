## Import accepts linear easing tuples that crash the keys editor
- where: apps/playground/src/blits/easing.ts:24 (inputsOf)
- scenario: Import a JSON composition with a keys stop whose ease is {"linear":[[0,0,0.5,1],1]}, then select the voice. The loader counts three inputs in the first tuple and accepts the file. The keys editor calls curve while building its lanes, and the engine throws because a linear point allows at most two inputs. The loader should reject the malformed ease before opening the composition.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/easing.ts
- size: line
- cause: missing maximum linear tuple length
- confidence: sure

## Editing a key strips authored path handles from the patch
- where: apps/playground/src/blits/keys.ts:119 (stopsOf)
- scenario: Load a composition with two offset stops from [0,0] to [100,0] and an out handle of [0,100] on the first stop, as the documented Keyframe handles field allows. Edit a key in the timeline. The original stop survives in the key's easing metadata, but rebuilding the patch only copies its ease and deltas. The stage's curved trajectory becomes straight even if the edit was on another channel.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: reconstructed stops only retain ease metadata
- confidence: sure

## The timeline samples curved offset keys as straight segments
- where: apps/playground/src/blits/keys.ts:9 (interpolateOf)
- scenario: Open a keys patch with an offset move from [0,0] to [100,0] and an out handle of [0,100] at the first stop. Blits follows a cubic with a positive y value at its midpoint. The timeline's offset track uses a component-wise lerp and gives y=0 at the same time. The timeline should sample the authored curve.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: offset interpolation ignores stop handles
- confidence: sure

## The keys timeline shows motion throughout a channel's full-pass wait
- where: apps/playground/src/blits/keys.ts:26 (timeOf)
- scenario: In the editor, set a 1000 ms keys pass with linear offset keys at phases 0 and 1 and a 1000 ms offset wait. Blits holds the first key until the pass ends, then jumps to the last. The timeline puts the keys at 0 and 1000 ms with their original linear easing, so its sampled value at 500 ms is halfway to the last key.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: collapsed channel timing retains interpolated segment easing
- confidence: sure

## Fast authored rotations can run backward in the score trace
- where: apps/playground/src/blits/course.ts:238 (advanceTurn)
- scenario: Set turn to the angle rule, use the default function patch that writes phase times 360, set its period to 100 ms and its voice rate to 4. The patch advances 240 degrees in the first 16.67 ms replay frame. The trace assumes every step takes the shortest arc and records minus 120 degrees instead, so it plots the opposite direction for the authored spin.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: design
- cause: fixed-rate angle unwrapping assumes less than half a turn per sample
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/weight.ts

<!-- done: 5 findings, files read: 7 -->
