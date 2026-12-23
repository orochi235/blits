## A late transport grid write changes how an earlier replay stage samples
- where: src/engine/history/tape/ahead.ts:192 (restage)
- scenario: On a transport with tape and an existing 10 ms grid, keep a stepping voice live. At mix time 25, make a taped call before probing, probe at sampled time 20, then change the transport grid to 5 ms. Advance, seek back before 25, and project past 25. Replay separates the original frame's probe from its late grid write, but both transports share the same mutable grid line. By the time the projection warms that earlier stage, its grid rounds 25 to the new grid's origin at 25. The step at that stage should see 20, as the actual probe did.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: line
- cause: replay stages share a mutable transport grid
- confidence: sure

## A subject drop changes a projection that was already created
- where: src/engine/history/tape/copy.ts:272 (carry)
- scenario: Cue a patch that keeps an accumulated value in per-subject state, sync and probe a subject through several frames, and save a projection ahead without probing it yet. Drop that subject on the live mix. The saved projection's first probe now reads the live voice's subject store after the drop and starts with fresh state. It should start from the accumulated state it stood on when created, just as an otherwise identical projection probed before the drop does. The eager copy for active subject fades only protects those fades.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: design
- cause: lazy carry reads the mutable live subject store
- confidence: sure
## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 2 findings, files read: 4 -->
