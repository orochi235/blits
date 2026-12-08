## Blend activation can silence a whole role under a default span
- where: apps/playground/src/blits/blend.ts:112 (blendActivationFault)
- scenario: Put two finite voices of one role under a span with its default queue order and click “blend role”. The button is enabled and setBlend saves the blend, but Mixer.blend rejects every member because its owner is not a together span. The activation should be refused while this span order is in effect, with the reason shown in the blend field.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: activation ignores the owning span's order
- confidence: sure

## A member's failed preparation can reserve a name in an uncued blend
- where: apps/playground/src/blits/cueGroups.ts:214 (cueMembers)
- scenario: Give two members the same name and introduce a patch error in the first. The first never gets past ready, yet the second gets a duplicate-name error. Repairing only the name on the second cannot make it play because the blend is already blocked by the first. Report that its blend has errors until the first member can actually claim the name, consistent with ordinary cue preparation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: name reserved before member validation
- confidence: sure

## Unblending can introduce a cycle through a last-match query
- where: apps/playground/src/blits/blend.ts:139 (setBlend)
- scenario: In authored order A, X, B, Y, make A and B a blend whose shared start waits on Y. Tag X and B as lead, give X a fixed start, and make Y wait on the last lead start. While blended, the cue order A, B, X, Y makes Y follow X and both blend members can start. Unblend and B becomes the last lead, so B and Y now wait on each other and the engine rejects Y's cue. The edit should guard against the new cycle just as blending does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cycle guard skipped when removing a blend
- confidence: sure

## Wiring an announcement can pass the diagram checks and then fail to cue
- where: apps/playground/src/blits/wire.ts:82 (queryForMark)
- scenario: Reproduce the final case in wire.test.ts. Cue lead first with a start anchored to follower. Drag the host announcement named lead to follower's start. wired returns a first-name query and the playground's cycle check treats the announcement as breaking the cycle. During compilation, the engine's first-resolver placement check follows the previously cued lead voice even though the announcement precedes it, detects the cycle, and rejects follower. The accepted connection should play from the announcement.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: cue-time cycle detection omits announcements for ordered resolvers
- confidence: sure

## A uniquely tagged middle announcement cannot be wired
- where: apps/playground/src/blits/wire.ts:79 (queryForMark)
- scenario: Announce beat three times, at 100, 300, and 500 ms, with a unique tag on the 300 ms occurrence. Drag that occurrence's mark to a voice's start. The drop is refused even though a query with that name and tag selects exactly the dragged occurrence. The same restriction also refuses a middle occurrence that is uniquely earliest in time when the host authored the occurrences out of chronological order.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection only considers name and announcement order
- confidence: sure

## Blend activation can strand a voice waiting for a member that changes owners
- where: apps/playground/src/blits/blend.ts:138 (setBlend)
- scenario: Give top-level A and grouped B the same ordinary role. Give B's sibling C a start anchor of { after: 'B' }. Enable blending with A first. B inherits A's top-level owner setting, while C stays grouped and its unqualified query can only see siblings. C loses its only placement target and stays pending. The owner change should preserve or reject the existing link, as joinGroup does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: copied owner bypasses anchor-loss validation
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 6 findings, files read: 5 -->
