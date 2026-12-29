## The beat preset can follow a voice instead of the announced beat
- where: apps/playground/src/blits/anchor.ts:273 (PLACEMENTS)
- scenario: In an unscored composition, name a top-level voice beat and add an authored beat announcement at 1000 ms. Apply “start with the mark ‘beat’” to a different top-level voice. The preset passes its scope check, but its bare name selects the beat voice cued after the announcement. The menu promises to follow the announcement.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx, apps/playground/src/blits/pickQuery.ts
- size: function
- cause: preset checks score visibility without selecting the promised source
- confidence: sure

## Voice presets can switch to a later live announcement with the same name
- where: apps/playground/src/blits/anchor.ts:129 (waitableOf)
- scenario: Insert “start after it ends” with a top-level intro voice ending at 500 ms as the suggested target. Use the Events panel to announce intro at 50 ms while the follower is still waiting. Its bare-name query uses the most recently cued match and can start it at the announcement, while an equivalent diagram wire can keep following the intro voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx, apps/playground/src/blits/pickQuery.ts
- size: function
- cause: preset resolves a voice name without accounting for live announcements
- confidence: sure

## The anchor checker stops before a future fade can resolve
- where: apps/playground/src/blits/anchorFaults.ts:67 (marksIn)
- scenario: Give a looping voice an end at 100 ms and another already-started voice an end after it, using a different write channel. Replace the first end with an any of the authored beat at 100 ms and a query for a channel no other voice writes. At sync 0 the unmatched member still has a lower bound of 0, so the engine has yet to choose the beat. Once the clock reaches the beat, the other member can no longer beat it and both ends can resolve. The checker stops at 0 because both starts exist, then refuses the edit as a lost end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settling checks only unresolved starts
- confidence: likely

## A placeholder announcement can hide a newly stranded follower
- where: apps/playground/src/blits/anchorFaults.ts:97 (awaited)
- scenario: Let middle start with lead and tail start with middle. A separate voice waits for a future announcement with name lead and tag external, where lead has no such tag. Edit middle's anchor to ask for peak of the first lead, where lead has no peak. The checker invents a lead announcement with tag external, which also matches middle's broader first query and answers even a custom mark. It accepts the edit because tail still appears to have a start in the check. In playback without that announcement, middle cannot supply the start tail previously followed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: simulated announcements also answer unrelated queries
- confidence: sure

## Wiring misses an announcement that needs both a tag and a time resolver
- where: apps/playground/src/blits/pickQuery.ts:24 (queriesFor)
- scenario: Load five announcements named beat in authored order at 100, 300, 700, 500 and 900 ms, with the middle three tagged accent. Wire the 700 ms node to a voice's start. It is neither first nor last overall or among the tagged marks, and neither earliest nor latest overall. The valid query {name: "beat", tag: "accent", resolver: "latest"} selects it, but the wire is refused because query generation never combines tags with earliest or latest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tagged candidates omit time resolvers
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/anchorFaults.ts
apps/playground/src/blits/pickQuery.ts
apps/playground/src/blits/wire.ts

<!-- done: 5 findings, files read: 4 -->
