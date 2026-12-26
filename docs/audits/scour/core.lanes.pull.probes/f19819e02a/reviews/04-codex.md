## An out-of-bound role member still waiting on its stagger can move the role ahead of an intervening voice
- where: src/engine/lanes/pull/gather.ts:69 (gatherRole)
- scenario: Cue three keys voices on an ordered color channel. Give the first and third the same role, and give the first a spatial bound that excludes a probed subject and a stagger that still delays it there. Give the middle voice and the third different overlapping colors. The noncontiguous lane role records the first voice as its lead before checking whether it shows, so it lays the third voice's color below the middle voice. The general path checks shown time even when outside the bound and skips the waiting member, so it lays the third voice's color over the middle voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bound skip stamps the lead before checking shown time
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 5 -->
