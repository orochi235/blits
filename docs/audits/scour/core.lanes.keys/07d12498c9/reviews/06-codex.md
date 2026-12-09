## The numeric keys fill overwrites mixed vector axes instead of applying their channel folds
- where: src/engine/lanes/keys/keyfill.ts:139 (unplain)
- scenario: On a busy lane, cue a constant-weight keys voice on `vec([mul(), angle()])` with a stop `[3, 90]` at weight 0.5. The presence of the angle sends the entire vector through `Kind.NUMBERS`, where the channel's `own` op falls through to replacement and produces `[3, 90]`. The general fold applies the two members' weighted operations and gives `[2, 45]`. A vector that also has a quaternion member loses that member's rotation fold for the same reason.
- evidence: read
- severity: medium
- size: line
- cause: angle-axis fast path bypasses the vector's own fold
- confidence: sure

## Crowd keys bypass a vector member's custom interpolation
- where: src/engine/lanes/keys/keyrows.ts:89 (KeyRows.add)
- scenario: Set a `sum()` channel's public `lerp` to interpolate with `u * u`, then use it in `vec(2, axis)`. A single-subject keys voice in a busy crowd animating `[0, 0]` to `[8, 8]` produces `[4, 4]` at phase 0.5. The vector's actual lerp invokes the member lerp and produces `[2, 2]` on the general path. If another track on the same voice forces the row out of the packed path, `foldKeys` still hardcodes straight interpolation for the vector track.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/lanes/qualify.ts, src/engine/fold/vec/vec.ts
- size: design
- cause: vector fold metadata is treated as proof of stock interpolation
- confidence: sure

## A weight signal can advance twice on the probe that takes its keys voice off lanes
- where: src/engine/lanes/keys/fill.ts:218 (signalled)
- scenario: Probe all subjects of a busy keys lane each frame. Give it a weight signal that returns 1 before 100 ms, then calls `setting.keep` to increment a per-subject counter and returns the counter divided by 10. At 100 ms, probe the first subject in lane order. The fill runs its signal and advances the counter to 1, invalidating qualification. The very probe that triggered the fill then reads the voice on the general path, which runs the signal again and returns 0.2 instead of 0.1. The documented exception for one subject skipped on the current frame does not cover this subject, which is probed on the current frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/contribution.ts
- size: design
- cause: the transition to the general path does not carry over the signal read
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 3 findings, files read: 4 -->
