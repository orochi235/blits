## Ramping from rest after seeking past a finite voice's end can leave it live indefinitely
- where: src/engine/voice/due.ts:264 (dueOf)
- scenario: Cue a finite voice at rate 0 on a synced mix. Between frames, seek it past its last pass and call `ramp(1, 100)`. The seek initially files an end visit, but the ramp invalidates that entry. At the new anchor the end is already behind the ramp, so `endsAt()` returns Infinity and the scheduler files nothing. A normal sync never makes the live-to-ended transition even though `visitOne` would find the passes exhausted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduling a future crossing instead of checking an already reached edge
- confidence: sure

## The every-frame due list keeps retired owners reachable after the mix goes idle
- where: src/engine/voice/due.ts:20 (DueQueue)
- scenario: Sync a plain owner and its last finite child through the child's natural end without history. The owner is visited first in cue order and scheduled again. The child then retires, taking its owner with it in the same sync. Pruning releases both voices, but the new every-frame entry still holds the owner directly. If the host stops syncing the now-inert mix, that entry keeps the departed voice and its state reachable indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: strong voice references in the every-frame queue
- confidence: sure

## A stagger error can leave a partial blend or arc playing without handles
- where: src/engine/voice/cue.ts:76 (cue)
- scenario: Blend two patches with one named subject and a stagger callback that throws on its second invocation, or give the callback to a later part of an arc. Preflight succeeds because it has yet to construct the voices' subject lists. The first cue enters the mix and the second throws while constructing its voice. The caller gets no handles, but the first blend member or the arc owner and its earlier parts remain in the mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/marks/arc-cue.ts
- size: design
- cause: committing each member before preparing the rest
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 3 findings, files read: 3 -->
