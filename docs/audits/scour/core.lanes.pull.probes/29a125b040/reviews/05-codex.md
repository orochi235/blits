## The lane copier can overwrite an array inherited by multiple output poses
- where: src/engine/lanes/pull/copyout.ts:51 (copier)
- scenario: Use an array-valued kit and two typed output objects that inherit their initial array from the same prototype, for example two `Object.create(mix.pose())` outputs made from one shared prototype. Probe a different subject into each after the lane is filled. Both the generated copier and its loop reuse the inherited array and skip assigning an own field. The second probe consequently changes the first output and the prototype. Each output should receive its own channel array.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: line
- cause: array reuse checks other channel names but skips ownership of the output field
- confidence: sure

## Pull history loses a present zero-width vector
- where: src/engine/lanes/pull/sample.ts:8 (valueAt)
- scenario: Put `vec(0, sum())` in a kit, then pull that channel into a zero-length Float64Array alongside a scalar column. The vector's pose is always `[]`, but Trail.poseIn calls valueAt with zero axes and the array flag set, so the recorded sample omits that key. A later from-current cue writing this vector and the scalar unnecessarily folds other voices again to get the empty vector, which can invoke their callbacks at the retarget time. The pulled vector should be reconstructed as `[]`.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/trail.ts
- size: line
- cause: the zero-axis return treats an empty array as an absent value
- confidence: sure

## Lanes truncate an ink pose used as a replacement color
- where: src/engine/lanes/pull/gather.ts:435 (foldInto)
- scenario: Probe an `ink()` mix showing opaque gray and use its five-number tint as the sole key of an `ink(last())` voice. Both channels expose `number[]`, and the source mix produces `[L, 0, 0, 0, 1]`. The general fold keeps the replacement intact. On a filled lane, foldInto copies four axes and copyout returns `[L, 0, 0, 0]`. `toHex` then shows the background because it interprets the fourth number as coverage. Selecting lanes should preserve the replacement value and its visible color.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/values/color/color.ts
- size: design
- cause: replacement values are stored at a fixed width that cannot preserve both color layouts
- confidence: sure

## Files read
src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 3 findings, files read: 5 -->
