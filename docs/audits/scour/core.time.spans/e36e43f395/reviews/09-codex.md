## Conclude waits behind children it cannot skip
- where: src/engine/time/fit.ts:264 (conclude)
- scenario: Give a queued span `fit: conclude()`, with a nested span taking 100 ms followed by a plain voice with no earliest bound. The nested span correctly plays, but the plain voice waits 100 ms to jump to its end. Conclude promises to jump each remaining child as early as its floor allows, which is immediately for the plain voice.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: design
- cause: skip flags remove duration without removing predecessor constraints
- confidence: sure

## A rate override that will be ignored can suppress spill
- where: src/engine/time/fit.ts:333 (settle)
- scenario: A custom fit sees a 120 ms playing voice whose handle rate is fixed and returns a 2x rate to fit a 100 ms budget. The fit accepts the plan and suppresses instant spill, but applying it restores the fixed rate and reports an overrun with `fell: false`. A pipeline also stops at the infeasible rate before reaching any later fit.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts, src/engine/time/spans.ts
- size: design
- cause: fit predicates use rate overrides that execution ignores
- confidence: sure

## A pending child turned backward is fitted as if it takes no time
- where: src/engine/time/span-plan.ts:66 (leftOf)
- scenario: In a queue, cue a 100 ms child with `earliest: 200`, set its handle's rate to -1 while it is waiting, and cue a third child after it. The handle puts the waiting child at elapsed 100, but the fit measures from there to the forward end and queues the third child at 200. The reversed child still has 100 ms to play and its successor should start at 300.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exit direction is considered only after a child begins
- confidence: sure

## A nested span's default priority appears as weak in the parent's fit
- where: src/engine/time/span-plan.ts:186 (planFit)
- scenario: A parent's custom fit allows overlap only for weak children. Cue a nested span with neither priority option set. Its own fit runs with strong priority, but the parent sees weak and can overlap it. The declared default for parentPriority is the nested span's effective priority.
- evidence: read
- severity: low
- fix:
- size: line
- cause: parent claim falls back to the raw option instead of the effective span priority
- confidence: sure

## A budget lapse drops a child still waiting for an earliest anchor
- where: src/engine/time/spans.ts:306 (lapses)
- scenario: Cue a 100 ms span with `spill: 'overrun'` and a child waiting for an earliest anchor on a named cue that the host will emit at 150 ms. Sync to 100 while the mark has no answer. The child is pending with an infinite start, so the span lapses and takes the child with it. The earliest contract says the child waits unplaced until the anchor answers, after which the overrun fit can place it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lapse equates an unresolved start with no remaining child
- confidence: sure

## A same-frame refit forgets a subject delay it has already observed
- where: src/engine/time/span-plan.ts:73 (forwardEnd)
- scenario: On a synced frame, cue a 300 ms voice first in a queue, with a dynamic stagger and no named subjects. Probe a subject whose stagger is 150 ms, then cue its queued successor before the next sync. The first voice is treated as pending for the fit because it began in this frame. The fit drops the observed delay and schedules its successor at 300 ms, even though the first voice keeps its start and its known subject plays to 450 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-frame placement uses named delays even for a voice that already served a read
- confidence: sure

## Files read
src/engine/time/fit.ts
src/engine/time/span-plan.ts
src/engine/time/spans.ts

<!-- done: 6 findings, files read: 3 -->
