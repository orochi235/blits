## A GPU-prepared angle tween keeps its wrapped target when reused on a plain numeric channel
- where: src/values/motion/motions.ts:391 (firstRun)
- scenario: GPU-sample a degree-angle tween from 350 to 10 without CPU-sampling its subject, then retire the voice while its subject remains registered. Cue the same patch on a plain sum channel in another mix and sample that subject. There are no numbered runs to prevent the change of channel, but the cached first stretch still targets 370. The plain numeric tween should head toward 10.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached first stretch stores an adjusted target with no way to restore the original
- confidence: sure

## Scheduling a push before cueing can suppress a hue drift's starting velocity
- where: src/values/motion/motions.ts:278 (cuedOn)
- scenario: Create a spring with stiffness and damping both 0, settle 0.05, an OKLab color starting near chroma 0.1, and an initial tangential velocity of 0.02 along the second chroma axis. Schedule a push for voice time 1000 before cueing it on ink. The push numbers the subject before the channel is installed, so the raw-axis settle test zeros the velocity. Before the scheduled push it stays still, while cueing before scheduling the same push preserves an initial hue rate of about 0.2 radians per second and rotates immediately.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: channel-dependent drift settling discards the original velocity before cue
- confidence: sure

## Reusing a patch across sequential mixes accumulates retired player registrations
- where: src/values/motion/motions.ts:598 (playOn)
- scenario: Keep a tween patch and reuse it sequentially in new preview mixes, retiring or dropping each previous mix. Let the tween play without calling set or to. Each cue adds a MotionOwner to players, and no cue or retirement removes inactive owners. The wrappers stay reachable through the patch even after their mixes are collected, and each successive cue scans the growing list.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inactive owner registrations are only swept on motion writes
- confidence: sure

## A tween easing can change its mix during a direct motion read
- where: src/values/motion/motions.ts:798 (read)
- scenario: Cue and probe a tween with a custom easing that calls the owning mix's sync only when armed. Arm it from host code, then call the patch's read at an interior time the easing has not sampled. The easing advances the mix during read because that path enters slope mode without marking the owning mix as being read. The same callback during a probe is refused, as required for easing callbacks in a read.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/stretch.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: direct motion evaluation bypasses the mix's read guard
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 4 findings, files read: 1 -->
