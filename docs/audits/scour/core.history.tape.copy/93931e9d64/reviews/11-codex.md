## Ahead replay skips the samples that carry a role's band through a taped weight change
- where: src/engine/history/tape/ahead.ts:108 (carries)
- scenario: Use the last-valued role and 0.6-on/0.4-off band from the role projection test, but drive its weight through taped handle writes. Start at weight 0.2 and probe, write 0.8 at 100 ms and probe on the next frame, then write 0.5 at 120 ms and probe at 150 ms. The role stays visible at 150 ms because the sample at 0.8 opened its band. Seek to the initial frame and project to 150 ms. The replay applies both writes, but a stateless patch with a numeric weight never qualifies for the intermediate sample, so the projected role sees 0.5 with its band still closed and omits the channel.
- evidence: read
- severity: medium
- fix: test/engine/history/tape/project.test.ts
- size: function
- cause: stage selection overlooks band hysteresis
- confidence: sure

## A historical child reads its retired owner's latest clock
- where: src/engine/history/tape/copy.ts:176 (copyVoices)
- scenario: Cue a finite clock-driven patch under an owner on a mix with history. Sample the child at 40 ms, change the owner's rate from 1 to 2 at 100 ms, then let the owner and child finish while the 40 ms frame is still retained. Project the 40 ms frame. The historical voice list includes both voices and takes their controls from that frame, but the live owner roster is now empty. The guard skips rewiring, so the copied child computes its local time using the retired owner's latest rate and anchor instead of the historical owner's rate of 1.
- evidence: read
- severity: medium
- fix: test/engine/history/tape/project.test.ts
- size: line
- cause: owner rewiring gated on the live roster
- confidence: sure

## A reduce callback can change the live mix while a projection advances its copy
- where: src/engine/history/tape/ahead.ts:200 (playTo)
- scenario: Cue a voice and sync a mix with a reduce callback that, when armed, clears its flag and sets that voice's handle weight. Arm it after sync and call project at a later time. The move samples reduce on the copy and only raises the copy's read depth. The callback's handle still belongs to the live mix, so the weight write succeeds and changes live playback during a read. The same write during a live sync is refused by the read guard.
- evidence: read
- severity: medium
- fix: test/engine/history/tape/project.test.ts
- size: function
- cause: only copied mixers are guarded during projection callbacks
- confidence: sure

## A later live probe can switch on a role in an already-created projection
- where: src/engine/history/tape/copy.ts:112 (copyAhead)
- scenario: Give a last-valued role a 0.6-on/0.4-off band. Probe the subject at weight 0.2 to close its band, set the handle weight to 0.5, and make two ahead projections at the same time. Probe the subject in the first projection and the channel is absent. Before probing the second projection, set the live weight to 0.8, sync, and probe so the live band opens. The second projection still has its copied weight of 0.5, but its first fold takes the now-open band from the live chain and returns the channel. Both projections should use the band state from when they were made.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, test/engine/history/tape/project.test.ts
- size: design
- cause: lazy role seed reads mutable live chain state
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts
<!-- done: 4 findings, files read: 4 -->
