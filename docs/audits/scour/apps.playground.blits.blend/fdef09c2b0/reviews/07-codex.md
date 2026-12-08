## A rejected blend leaves its other members missing without field errors
- where: apps/playground/src/blits/cueGroups.ts:257 (cueMembers)
- scenario: Cue a two-member blend under a span with order 'together', with both members sharing a negative rate. The engine rejects the first member with an indexed error and cues neither member. cueMembers reports only the first, so the playground's error-based timing graph still treats the second as an available anchor target. Every omitted member needs an error, with the engine's specific error on the member it identified.
- evidence: read
- severity: medium
- size: line
- cause: indexed error handling skips the other omitted members
- confidence: sure

## A nested span's child priority overwrites its own fitting priority
- where: apps/playground/src/blits/cueGroups.ts:191 (ready)
- scenario: Set a nested span's Span priority to required and its Hints priority to weak. groupSpecOf writes required, then ready overwrites it with weak. Fitting reads this same field as the nested span's own priority, so the inner fit can overrun instead of spilling lower-priority children. The two UI controls need independent effects.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, src/engine/time/spans.ts, src/types/voice.ts
- size: design
- cause: one runtime field serves two independent priorities
- confidence: sure

## Enabling a blend inside a queue span removes all of its voices from playback
- where: apps/playground/src/blits/blend.ts:112 (blendActivationFault), apps/playground/src/blits/blend.ts:129 (setBlend)
- scenario: Give two finite voices inside a newly created span the same role and click Blend Role. The default order is queue, both voices play before the edit, and the activation check allows the edit. mix.blend requires order 'together' and refuses the entire blend. The activation guard should surface that requirement before enabling the blend.
- evidence: read
- severity: medium
- size: function
- cause: blend activation omits the owning span's order constraint
- confidence: sure

## Joining or activating a blend can strand an existing sibling anchor
- where: apps/playground/src/blits/blend.ts:138 (setBlend), apps/playground/src/blits/blend.ts:151 (withVoice)
- scenario: Put the first voice of a role inside an owner and leave a second voice of that role at the top level. Give a third top-level voice a plain-name start anchor to the second. Activating the blend copies the first voice's owner to the second, so the third voice's sibling-scoped query can no longer find it. The same happens when editing the second voice's role to join an already active blend. Group moves already refuse edits that lose an existing anchor target.
- evidence: read
- severity: medium
- size: line
- cause: owner synchronization checks cycles but skips target loss
- confidence: sure

## A host-mark wire can pass the editor check and fail the engine's cue check
- where: apps/playground/src/blits/wire.ts:82 (queryForMark), apps/playground/src/blits/wire.ts:107 (placed)
- scenario: Cue Lead first with a start anchor waiting on Follower. Announce a host mark named Lead and drag it onto Follower's start. wired saves a first-resolver query and the editor's cycle check treats the announcement as the answer. During cueing, checkPlacement follows the already cued Lead for first/last checks even though its matching announcement was registered earlier, finds the cycle, and rejects Follower. The wire should cue and start Follower from the selected announcement. The existing wire test for this sequence checks only the saved query.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: engine cycle preflight omits announcements from first/last candidate ordering
- confidence: sure

## Wiring rejects a middle announcement even when it is the unique earliest match
- where: apps/playground/src/blits/wire.ts:80 (queryForMark)
- scenario: Load three same-name announcements authored at 300, 100, and 500 ms in that order, with no same-name voice or group. Drag the 100 ms mark onto a voice's start. The wire is refused because the mark is neither first nor last in authoring order, although a query using resolver 'earliest' uniquely selects it.
- evidence: read
- severity: low
- size: function
- cause: mark wiring only considers authoring-order resolvers
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts
<!-- done: 6 findings, files read: 5 -->
