## Plain name queries hide a live host mark that takes over from a voice
- where: apps/playground/src/blits/timingBuilder.ts:93 (Builder.source)
- scenario: Give a voice named gate a future start, and make a second voice wait with {"with":"gate"}. Announce gate now from the Events panel → the pending voice can start from the new announcement, which has the later resolver order, while the Timing graph keeps pointing at the future voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: direct-node shortcut excludes live announcements
- confidence: sure

## An optional cyclic branch blocks an otherwise valid timing wire
- where: apps/playground/src/blits/anchor.ts:138 (waitsOnSelf)
- scenario: Let B start with any of A's start or the host's announced beat, then wire A to start with B → the editor rejects the wire even though the beat can place B independently and blits checks an any join for a cycle only when every branch cycles. A time-based query with an independent candidate is rejected for the same reason.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: graph reachability treats every candidate as mandatory
- confidence: sure

## A blend cannot be wired to a host mark named after one of its members
- where: apps/playground/src/blits/anchor.ts:142 (waitsOnSelf)
- scenario: Wire the host's announced beat to a root blend member named layer, with another member named beat → the shared anchor reaches both members and the checker refuses the edit for the beat member, although blits accepts the announcement as its answer. The same self-name shortcut also ignores tag and writes constraints on the alleged self-match.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: incomplete self-match and fallback checks
- confidence: sure

## Cycle checker misses a plain owner's dependency on its children
- where: apps/playground/src/blits/anchor.ts:158 (waitsOnSelf)
- scenario: Put a child in a plain owner with no out anchor and give the owner and root voice A the same score. Have the child wait on A by explicitly querying that score, then wire A's start to the owner's end → the editor accepts a cycle through the child's out. With the owner and child cued before A, blits rejects A at cue time because the owner's end depends on its children.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: missing child-out dependencies and owner coast mapping
- confidence: sure

## Moving the selected tag match can leave an anchor waiting on a missing mark
- where: apps/playground/src/blits/anchor.ts:88 (losesAnchor)
- scenario: Three root voices carry tag lead, with a peak mark on the first and third only. A fourth voice follows {"of":{"tag":"lead"},"mark":"peak"}. Move the third voice into an owner → the edit passes because the first still has peak, but the default last query selects the second, which has no peak.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: target-existence test ignores first and last resolver selection
- confidence: sure

## A zero-period function patch cannot edit hits or marks
- where: apps/playground/src/blits/composition.ts:205 (passOf)
- scenario: Set a function patch's period to 0 and edit a hit or named mark at 100 ms → the editor clamps the input to 0, and even 0 fails the pass check. The loader allows this period and the engine treats it as an unbounded pass for hit and mark validation.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: zero duration treated as an empty bounded pass
- confidence: sure

## A custom span fit can overlap children while the diagram says they wait
- where: apps/playground/src/blits/timing.ts:143 (timingOf)
- scenario: Leave a queue span's duration unset and give it a custom fit that returns the incoming plan with share set to 0. Give its second child overlap permission → the fitter lays the two children out together, while the graph labels the edge “then” and attributes the second child's turn to the first child's out.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: overlap detection assumes every fit requires a duration budget
- confidence: sure

## The wire cycle check uses row order for candidates cued together in a blend
- where: apps/playground/src/blits/anchor.ts:133 (waitsOnSelf)
- scenario: Arrange rows B, X, C, A with B and C in a blend, X and C tagged lead, and A waiting on the last lead. Wire A's start to C's start → the cycle checker picks C and refuses. Compilation cues B and C together ahead of X, so A actually picks X and can free the blend.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: displayed row order used as cue order
- confidence: sure

## Placement JSON rejects queries for an empty name that playback can resolve
- where: apps/playground/src/blits/anchor.ts:206 (queryFault)
- scenario: Import a composition with a voice whose name is the empty string, then paste {"start":{"with":""}} into another voice's anchor → the playground rejects the anchor even though the name passes composition validation and the engine matches it by exact equality. An object query with name set to the empty string fails the same way.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: valid empty selector treated as missing
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/writes.ts

<!-- done: 9 findings, files read: 5 -->
