## A failed first relink after seeking consumes the marker needed to retry it
- where: src/engine/lanes/subjects/lanesubjects.ts:47 (renew)
- scenario: Probe a subject, seek backward with history, and have a target or stagger callback throw once while the subject's carried chain is first relinked. `renew` overwrites its `NaN` sentinel before `relink` calls `linkAll`. On failure the chain table still points to the old head, but `headOf` now exposes it as current for slot-based lookups. A retry also treats it as an ordinary old chain and may carry over its pre-seek role bands. The slot should remain marked as carried until the replacement chain has linked successfully.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts
- size: function
- cause: seek marker cleared before callback succeeds
- confidence: sure

## Forgetting the last debtor leaves the fill marked as having debts
- where: src/engine/lanes/subjects/owed.ts:33 (Owed.any)
- scenario: A laned motion defers a timed change to the general path for one subject during a fill. Drop that subject in a callback during the fill, so deferred removal calls `Owed.forget` as the fill ends. The slot no longer owes anything, but the list survives and `any()` still returns true. A swap-remove pull that could move a remaining subject into that free number now rejects renumbering on this stale debt, so it loses the consecutive slot order. The guard should answer whether any live slot still owes a list.
- evidence: read
- severity: low
- size: function
- cause: retained list count used as active debt count
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 2 findings, files read: 4 -->
