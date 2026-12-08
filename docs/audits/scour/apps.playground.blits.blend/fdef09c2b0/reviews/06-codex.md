## Enabling a blend inside a default span removes all its voices from playback
- where: apps/playground/src/blits/blend.ts:112 (blendActivationFault)
- scenario: Put two finite, non-looping key voices with the same role in a span whose order is unset. Both cue independently, and the Blend control enables the conversion. Activation copies the span owner into the shared spec, but the span defaults to queue order and mix.blend requires together. Both voices disappear until the span order is changed or the blend is removed. Activation should detect that incompatibility before committing.
- evidence: read
- severity: medium
- size: function
- cause: missing span order validation
- confidence: sure

## Removing a blend can close a placement cycle by changing cue order
- where: apps/playground/src/blits/blend.ts:139 (setBlend)
- scenario: Use voice order A, C, B, Reply. A and B form a blend and both start with Reply. B and C carry tag "lead", and Reply starts with the last "lead". The blend puts B next to A, so C determines Reply's start. Removing the blend puts B back after C and makes Reply and B wait on each other. The unblend path skips the new-cycle check that the enable path already uses.
- evidence: read
- severity: medium
- size: line
- cause: placement cycle check only runs when enabling
- confidence: sure

## An indexed cue failure leaves the other omitted blend members looking available
- where: apps/playground/src/blits/cueGroups.ts:257 (cueMembers)
- scenario: In a together span, blend a finite key voice and a period-zero function voice with loop false. The function is indefinite, so mix.blend throws an indexed error before creating any member. Only the function voice receives an error. App builds its faulted set from those errors, so timing can still depict the omitted key voice as a candidate for an anchor. Mark every omitted member, as cueMembers already does when a spec fails before mix.blend.
- evidence: read
- severity: medium
- size: function
- cause: indexed error reports only the offending member
- confidence: sure

## Blending voices can strand an existing sibling anchor
- where: apps/playground/src/blits/blend.ts:138 (setBlend)
- scenario: Put A and B in different plain owners with the same role, and put Reply beside B with a plain-name start anchor on B. Enabling the blend from the role copies A's owner to B. Reply's unchanged query can now no longer find B because unqualified queries only search siblings. The same happens in withVoice when an anchored sibling joins a blend under another owner. The edit should preserve the query's target or refuse the move, as the ordinary group move does.
- evidence: read
- severity: medium
- size: function
- cause: shared owner changes bypass lost-anchor checks
- confidence: sure

## A mark wire that should break a cycle is saved but refused during cueing
- where: apps/playground/src/blits/wire.ts:107 (placed)
- scenario: Announce "lead" at 100 ms and give a voice named "lead" a start anchor on "follower". Wire the announced mark to follower's start. The editor saves a first-resolver query and accepts it because the announcement was queued before the voices. The engine's placement check sees the same-name voice, ignores the earlier announcement in its first-resolver branch, and rejects follower as cyclic. The engine should cue follower at 100 ms, which also frees lead.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: first resolver's cycle check ignores announcement order
- confidence: sure

## An uncued same-name voice blocks a wire to the last host announcement
- where: apps/playground/src/blits/wire.ts:79 (queryForMark)
- scenario: Announce "beat" at 100 and 300 ms, and add a voice named "beat" with an invalid patch expression. Show the 300 ms mark in Both through another voice's existing plain-name anchor on beat. Timing excludes the uncued voice and displays that second announcement, but dragging it onto a new voice's start returns null because queryForMark counts the failed voice as a candidate. A plain-name anchor would resolve to the 300 ms mark in the actual mix.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/BothPanel.tsx
- size: function
- cause: wiring ignores the cue failure set timing already uses
- confidence: sure

## Joining a span-owned blend by role can make every member unplayable
- where: apps/playground/src/blits/blend.ts:151 (withVoice)
- scenario: Start with a playing blend of finite key voices inside a together span and a spring voice outside it. Give the spring the blend's role in the voice editor. withVoice copies the lead's owner to the spring and accepts it because capture, shared marks, and anchors pass their checks. A span cannot fit the spring, so cueMembers then omits the whole blend. The role edit should refuse the incompatible join and keep the current blend playing.
- evidence: read
- severity: medium
- size: function
- cause: implicit blend reparenting skips span child validation
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 7 findings, files read: 5 -->
