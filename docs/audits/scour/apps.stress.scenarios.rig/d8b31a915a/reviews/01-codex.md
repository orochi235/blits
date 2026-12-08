## Rig's browser demo advances its clock by a fixed amount per render
- where: apps/stress/src/scenarios/rig/scenario.ts:162 (step)
- scenario: Open Rig on a 120 Hz display or drop frames on a busy machine. The page supplies one frame index per animation callback and the rig turns each into exactly 16.7 ms of mix time, so clips play at double speed or slow down respectively. The demo should sync the mix to the animation callback's time. The CLI's fixed simulation step is specified by its workload contract.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: browser playback uses the benchmark frame index as its clock
- confidence: sure

## Gait crossfades run in the frame driver outside the mix
- where: apps/stress/src/scenarios/rig/scenario.ts:126 (drive)
- scenario: When a character switches gait, each rendered frame nudges and renormalizes its clip weights. Pausing the named mix with its rate still lets those weights change and display a different blend of the paused clips. Gait weights should be animated by blits so they pause with the clips.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-loop blend weights
- confidence: sure

## The IK reach envelope continues while the mix is paused
- where: apps/stress/src/scenarios/rig/scenario.ts:145 (drive)
- scenario: Pause the rig mix just as a character starts its reach. The host still computes the rise, hold and fall from the frame index and reports the IK input change, so the arm animates through the pause. The envelope and its reach schedule should follow the mix clock.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: host-driven IK envelope
- confidence: sure

## The Rig mix has no history for panel scrubbing
- where: apps/stress/src/scenarios/rig/scenario.ts:69 (rig)
- scenario: Play through a gait change or a reach, then seek back in the panel. The mix has no history configured and the rig's current gait weights and IK targets are held in mutable arrays, so the previous pose cannot be restored. The demo should support seeking back to the pose it showed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: no history and externally held animation state
- confidence: sure

## The rotation checkpoint skips the bulk output that the benchmark reads
- where: apps/stress/src/scenarios/rig/scenario.ts:228 (checkpoint)
- scenario: Run a rig checkpoint where the bulk `pull` path writes a wrong quaternion to a bone's rotation slot but `probe` returns the correct pose for that bone. The checkpoint passes because it checks the pulled position but reads the rotation again through `probe`. It should check the rotation that `read` exposes in its output buffer.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: quaternion assertion reads through a different API
- confidence: sure

## Quaternion comparison can treat an invalid rotation as an exact match
- where: apps/stress/src/scenarios/rig/expect.ts:82 (angle)
- scenario: A checkpoint expects the identity quaternion and reads a malformed quaternion such as `[0.01, 0, 0, 1]`. Its dot product with identity is 1, so the checker reports zero radians and passes it. Even after normalization it is about 0.02 radians off, and the original result violates the unit quaternion contract.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: function
- cause: unchecked unit-length assumption in angular distance
- confidence: sure

## Sampled rig frames charge correctness checks to step time
- where: apps/stress/src/scenarios/rig/scenario.ts:162 (step)
- scenario: Run a short benchmark such as `--frames 30`. The seeded selection marks many timed steps, and each marked step includes another bulk read plus per-bone reference interpolation and probes before the runner stops its step timer. The reported step times therefore mix workload timing with oracle timing, and the timed read on those frames follows a pull that already ran.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts, apps/stress/src/scenario.ts
- size: design
- cause: checkpoint runs inside the timed step
- confidence: sure

## The rig drawing saturates most of the IK reach
- where: apps/stress/src/scenarios/rig/view.ts:30 (near)
- scenario: During a reach, every held arm joint gets a height between 0.5 and 1.5. All heights from 0.2 up map to the same display offset, so a joint can stop moving vertically well before the rise finishes and stay fixed during the start of the fall. A bounded display scale can preserve the distinct heights throughout the reach.
- evidence: read
- severity: low
- fix:
- size: function
- cause: height clamped below the entire hold range
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 8 findings, files read: 4 -->
