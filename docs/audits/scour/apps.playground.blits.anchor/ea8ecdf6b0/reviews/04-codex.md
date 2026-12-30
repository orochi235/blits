## The mark preset gives up after the first eligible voice
- where: apps/playground/src/blits/anchor.ts:135 (waitableOf)
- scenario: An asker has two cued siblings with unique names. Only the second defines a custom "peak" mark. The anchor menu disables “start at the mark ‘peak’ it places inside itself” because AnchorRow gives every preset the first sibling and presetFault checks only that sibling. The preset should be available with the second sibling as its target.
- evidence: read
- severity: low
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: target selection runs before preset-specific eligibility checks
- confidence: sure

## Anchor edit checks use row order for blends that cue together
- where: apps/playground/src/blits/anchorFaults.ts:34 (settle)
- scenario: Rows contain blend member A, ordinary voice B, then blend member C. B and C both have tag "lead" and define a "peak" mark. Another voice anchors to "peak" on the last "lead". cueAll cues A and C together, then B, so B supplies the mark. Removing B's "peak" breaks the anchor, but the checker puts C last and accepts the edit because C still defines "peak".
- evidence: read
- severity: medium
- fix:
- size: function
- cause: row order substituted for engine cue order
- confidence: sure

## An expired mark still counts as an answer to a next query
- where: apps/playground/src/blits/anchorFaults.ts:142 (answered)
- scenario: A voice uses a start anchor with resolver "next" for a tagged host mark. The Marks panel has tagged announcements at -200 ms (preroll) and 2000 ms. Deleting the 2000 ms mark leaves the voice pending because the -200 ms mark is already past on the first sync. The checker accepts the deletion because a matching announcement remains.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: time-based resolvers reduced to candidate existence
- confidence: likely

## A mark with the right time cannot be wired when a voice shares its name
- where: apps/playground/src/blits/pickQuery.ts:18 (picked)
- scenario: A voice named "beat" starts at 100 ms and the score announces untagged "beat" marks at 200 and 300 ms. Drag the 300 ms mark to another voice's start in Both. The first query selects 200, the last selects the voice, and the picker rejects all time resolvers as soon as it sees the voice. A latest query resolves to the dragged 300 ms mark in blits.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/wire.ts
- size: design
- cause: time resolvers discarded whenever a matching item exists
- confidence: sure

## The beat preset can follow a voice instead of the host mark
- where: apps/playground/src/blits/anchor.ts:274 (PLACEMENTS)
- scenario: A composition announces an unscored "beat" at 2000 ms and has a top-level voice named "beat" at 500 ms. On another top-level voice, select “start with the mark ‘beat’”. The preset emits a bare name, so the cue wins over the earlier-issued announcement and starts the asker at 500 ms. The option promises the host's mark. The two join presets also use the same bare query for their beat branch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: default last resolver also admits matching voice cues
- confidence: sure

## Background anchor checks can treat an invented announcement as part of the score
- where: apps/playground/src/blits/anchorFaults.ts:31 (settle)
- scenario: A waits for a future announcement named "release" tagged "lead". An indefinite voice X has tag "lead" and B starts after the first "lead". C starts with B. In playback the first lead is X and B and C stay pending. The checker injects a "release" announcement at 0 before X is cued, so it sees B and C placed. Clearing A's anchor removes the synthetic mark, and the checker can reject the edit for taking away C's answer although C never had a start to follow.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: speculative marks injected into the shared query scope
- confidence: sure

## Anchor checking stops advancing while end anchors are still settling
- where: apps/playground/src/blits/anchorFaults.ts:67 (marksIn)
- scenario: X has already started but waits for its end on a custom mark absent from a matching voice. A has started and its end uses an "any" of X's end and a host mark at 1000 ms. B uses "after A" as its end anchor and has also started. Playback can place A and B's ends after the fallback time is reached. The checker stops at 0 because every start is already known. Changing A to loop indefinitely without its end anchor can therefore leave B without its previously working end and pass the edit check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: start-only completion condition
- confidence: likely

## A custom mark accepted by the loader cannot be referenced in placement JSON
- where: apps/playground/src/blits/anchor.ts:177 (anchorFault)
- scenario: Load a score with a voice "intro" whose custom marks include {"": 250}. The loader's marks validator and the engine accept the key. Typing {"start":{"of":"intro","mark":""}} into the Anchor field is rejected, even though the same placement cues against blits and resolves to 250 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: placement validator adds a nonempty restriction absent from the mark validator
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/anchorFaults.ts
apps/playground/src/blits/pickQuery.ts
apps/playground/src/blits/wire.ts

<!-- done: 8 findings, files read: 4 -->
