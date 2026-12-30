## An anchor cannot refer to an empty-named inner mark that the composition accepts
- where: apps/playground/src/blits/anchor.ts:177 (anchorFault)
- scenario: Load a voice with `marks: {"": 100}`, which the composition loader accepts, then enter `{"start":{"of":"intro","mark":""}}` on its follower. The placement editor rejects the name even though the anchor type accepts it and the engine can look up that exact mark key.
- evidence: read
- severity: low
- fix:
- size: line
- cause: an extra nonempty check on the anchor's mark name
- confidence: sure

## The anchor checker misses future answers when the first playback step places nothing
- where: apps/playground/src/blits/anchorFaults.ts:70 (marksIn)
- scenario: In a 1 s composition, a voice starts at the earlier of a known mark at 2 s and an unresolved mark on a looping sibling. The engine can place the start once its clock passes 2 s and the unresolved branch can no longer win. The checker stops its playback at 1 s if there were no new marks on that step. If that voice originally used a 500 ms known mark and another voice follows it, moving the known mark to 2 s can be refused as a lost answer even though playback still places both voices.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one step without new marks is treated as proof that no further marks can land
- confidence: likely

## A future announcement fabricated for one anchor can mask a different anchor's cycle
- where: apps/playground/src/blits/anchorFaults.ts:94 (awaited)
- scenario: A and B both have the tag `lead`. A starts with the first `lead` and B starts with A. With no authored announcements, A and B depend on each other. Add an unrelated voice waiting for `{name:"beat",tag:"lead"}` to be announced live. The checker injects that announcement before cueing, so A's first-tag query picks it and the checker can accept the cycle. The real build has no such announcement and refuses the cyclic placement.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-anchor hypothetical answers are installed globally before cueing
- confidence: sure

## Interleaved blend members are checked in row order instead of actual cue order
- where: apps/playground/src/blits/anchorFaults.ts:34 (settle)
- scenario: Put a blend member named `lead` first, a standalone `lead` second, and another member of that blend named `lead` third. Give the standalone voice a differently timed end and let all three write the same channel. Drag from the third row's end to a follower's start. The query picker sees that row as the last `lead`, but compilation cues both blend members at the first row, so the wire follows the standalone voice's end. The same order mismatch affects dependency checks using `first` and `last`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the settled item list preserves row order instead of sorting by engine handle ID
- confidence: sure

## A mark that is selectable by tag and time cannot be wired
- where: apps/playground/src/blits/pickQuery.ts:29 (queriesFor)
- scenario: Author five `beat` marks in this order: 100 ms untagged, 600 ms tagged `accent`, 500 ms tagged `accent`, 700 ms tagged `accent`, and 900 ms untagged. The 500 ms occurrence is earliest by time among accents, while neither first nor last by cue order. Dropping its port on a follower refuses the connection even though `{name:"beat",tag:"accent",resolver:"earliest"}` selects it and ignores an untagged live `beat`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tag filters are generated only with cue-order resolvers
- confidence: sure

## Wiring the first writer of a channel can fail when the source shares its name
- where: apps/playground/src/blits/pickQuery.ts:34 (queriesFor)
- scenario: Author a `lead` announcement and then two same-named voices that both write glow and have no tags. Wire the earlier voice's end to a follower. It is neither first nor last by name, and the generated writes query takes the last glow writer, so the drag is refused. Combining `writes:"glow"` with `resolver:"first"` picks that earlier voice and continues to pick it if the host announces another `lead`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: writes filters are generated only with the default last resolver
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts  
apps/playground/src/blits/anchorFaults.ts  
apps/playground/src/blits/pickQuery.ts  
apps/playground/src/blits/wire.ts

<!-- done: 6 findings, files read: 4 -->
