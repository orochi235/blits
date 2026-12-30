## An endless child is discarded when its owner turns back across its start and is due to return
- where: src/engine/time/owner.ts:175 (behind)
- scenario: In a mix with history, cue a looping child at owner time 100 under a plain owner. At owner time 150 set the owner's rate to -1 and ramp it to +1 over 400 ms. The owner crosses 100 in both directions and bottoms out at 50. When the only child goes quiet at the backward crossing, the owner is released and the child never returns on the forward crossing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: Infinite span excludes the lower return edge
- confidence: sure

## A live owner retains expired coast history until another child leaves
- where: src/engine/time/owner.ts:62 (Holding.trim)
- scenario: Keep a looping child under an owner in a mix with a rolling history window. During a burst, cue finite children with `freeze: 'after'` and progressively later ends, then fade each out after its passes finish so it leaves the owner. Then keep syncing with only the looping child. Once the burst has aged out of history, the owner still retains every increasing coast recorded during it, even though only the latest can affect a read or seek. The array can retain the full size of the burst for the rest of the owner's lifetime.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: Coast pruning runs only on child departure
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/started.ts

<!-- done: 2 findings, files read: 3 -->
