## Parting the last reached subject changes the rest-fade controls without recording the change
- where: src/engine/voice/fade.ts:245 (letGo)
- scenario: With history, probe the only subject of a looping voice, start a fade at rest, then immediately fade that subject out with over: 0. The live voice marks the rest fade empty and retires on the next move. Seek to a retained frame after the subject left and before retirement. The parting is restored but the control log still contains the original rest fade, so the next move has zero seen subjects and no restEmptied flag and can leave the voice fading indefinitely. Dropping the same subject records the control change.
- evidence: read
- severity: medium
- size: line
- cause: subject parting omits the control log update after unrecord changes the ramp
- confidence: likely

## A partial replacement using the same motion erases its newly inherited velocity
- where: src/engine/voice/replaces.ts:60 (replace)
- scenario: After the first sync, cue a spring with initial velocity 100 on A and B with tag moving. Before probing either subject, cue the same spring instance on A with replaces: 'moving'. The freshness check passes and the unframed donor lends 100. The old voice still names B, so replacement parts only A while the old voice still owns the motion. That part releases A, and release clears the loan that was just installed. A starts at 100 instead of 200. The one-subject version retires the old voice whole and preserves the loan.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: velocity loan installed before departing donor subjects are released
- confidence: sure

## A replayed replacement can leave a fully replaced voice alive
- where: src/engine/voice/replaces.ts:69 (leave)
- scenario: On a taped mix, cue a tagged looping voice on A and B, fade B out over 50 ms, and after the ramp finishes cue a replacement on A. The live mix has moved B to parted, so replacing A retires the old voice and a cue anchored to its end can start. Seek into B's ramp and project ahead across the replacement. The projected move leaves the completed ramp in parts, so the replacement treats B as a remaining subject and only parts A. The old loop never gets the live retirement time for its end anchor.
- evidence: read
- severity: medium
- size: function
- cause: whole replacement checks completed parts only after live teardown
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 3 findings, files read: 3 -->
