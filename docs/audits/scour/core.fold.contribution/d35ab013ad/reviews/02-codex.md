## A bounded first role member loses the role's fold position outside its bound
- where: src/engine/fold/contribution.ts:91 (contribution)
- scenario: Cue a bounded role member, then an ordinary voice, then an active member of the same role. For a subject outside the first member's bound, a non-stepping first member without recorded inputs or `from: 'current'` returns null before the weight-zero role handling runs. The role folds after the ordinary voice. With an unbounded signal returning the same zero, it folds before the ordinary voice. Two half-weight replacements toward different targets give different poses in those two orders.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound shortcut bypasses role registration
- confidence: sure

## A channel named __proto__ cannot be initialized on a fresh pose
- where: src/engine/fold/blank.ts:24 (blanks)
- scenario: Pass a kit with a computed own channel key `['__proto__']` and a numeric rest. The pose constructor assigns through the inherited prototype setter, which ignores a number. Even probing the empty mix leaves the pose without the numeric channel, because the fold's rest assignment hits the same setter.
- evidence: read
- severity: low
- fix: src/engine/fold/fold.ts
- size: function
- cause: inherited setter intercepts channel initialization
- confidence: sure

## Retargeting uses the wrong starting speed when its own clock is remapped
- where: src/engine/fold/contribution.ts:527 (clockSpeed)
- scenario: Probe a moving subject twice, then retarget from current with a 100 ms keys patch and a linear remap over [0, 100] with length 200 ms. The slope is converted using the voice rate, but readKeys evaluates the bend in source time, which now advances at half that speed. At rate 1 the retarget leaves at half the observed mix-time speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slope conversion omits the voice's source remap
- confidence: sure

## A probe before the first sync can poison the next retarget
- where: src/engine/fold/contribution.ts:502 (samplesOf)
- scenario: Probe a subject without an output object before the first sync, then sync and probe the same subject with a live voice giving it a different numeric pose. The initial rest pose is stored at NaN in lastPoses, and the live pose is stored on the chain head. The sort leaves the NaN sample first, so a subsequent from-current voice starts at the stale rest and computes a NaN time difference for its initial slope.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: untimed pose participates in chronological ordering and velocity estimation
- confidence: sure

## Stateful owner weights retain future signal state on a seek back
- where: src/engine/fold/weigh.ts:157 (ownerBase)
- scenario: Give an owner a weight signal whose setting.keep cell advances each frame and changes its child's weight. Probe for several frames under history, seek back, and probe again. The owner's record was never snapshotted, so restoring it clears the probe cache while preserving the future cell. The first read after the seek advances that future cell again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner signal reads bypass record snapshots
- confidence: sure

## An owned patch misses the final catch-up step when its owner runs it back past its start
- where: src/engine/fold/contribution.ts:162 (contribution)
- scenario: Put a stepping child on an owner already running backward and have the child freeze before its start. Probe just before the owner carries it across its start, then first probe again after the crossing. The frozen-before branch asks ranBackTo for the crossing, which always returns NaN for an owned voice. The patch remains at the previous probe's state instead of advancing through the final interval to the crossing as an equivalent unowned patch does.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/time/origin.ts
- size: design
- cause: frozen-before stepping cannot locate an owned clock crossing
- confidence: sure

## atRest can fold a role member that already left at rest
- where: src/engine/fold/contribution.ts:652 (read)
- scenario: In a sum channel, give a role two full-weight alternatives returning 0 and 10, with the first fading at rest, and add an ordinary voice contributing -10. Probe when the first member reaches 0. The normal fold drops it and returns 0. If this is the first atRest call, there is no cached rest stamp from the probe. Its dry fold reuses the first member's delta and includes it at full weight, averages the role to 5, and reports false.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: dry cache hit skips the rested record guard
- confidence: sure

## A nested probe can misattribute an outer patch's event
- where: src/engine/fold/contribution.ts:129 (contribution)
- scenario: In a patch for subject A, probe subject B on the same mix to read its pose, then call the original setting.send. Let B's probe end on a different voice that targets B. The nested fold leaves the mix's sending record pointing at B's voice and subject. The outer event drains with B's identity.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: nested contributions overwrite the active send context
- confidence: sure

## Fixed-step catch-up gives each step the final probe's elapsed time
- where: src/engine/fold/contribution.ts:393 (tick)
- scenario: Use a stateful patch with stepMs 10 and exact catch-up whose step accumulates setting.elapsed. With a voice starting at 0 and a first probe at 40 ms, the four callbacks all see elapsed 40 and accumulate 160. Probing at 10, 20, 30 and 40 ms accumulates 100. The documented exact catch-up gives the same state however late the subject is first probed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed-step sampling updates timestamp but keeps the enclosing probe's elapsed and pass
- confidence: sure

## Files read
src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 9 findings, files read: 3 -->
