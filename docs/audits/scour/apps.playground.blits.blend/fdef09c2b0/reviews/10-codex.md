## A middle announcement cannot be wired as the last occurrence of its tag
- where: apps/playground/src/blits/wire.ts:89 (queryForMark)
- scenario: Announce beat at 100, 300, and 500 ms in that order and tag the first two accent. Drag the 300 ms mark to an unrelated voice's start. The wire is refused because the tag occurs earlier and 300 ms is neither time extreme. A query for beat tagged accent with resolver last selects exactly the requested occurrence.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tag disambiguation only tries first
- confidence: sure

## Turning on a blend can strand a follower waiting for a member's end
- where: apps/playground/src/blits/anchor.ts:133 (losesAnchor)
- scenario: Give an endlessly repeating lead and a finite one-pass accent the same role. Set a third voice to start after the accent ends. Before blending, the follower starts after the accent's pass. Enable the role's blend in BlendField. The accent inherits the endless loop, but the guard counts its built-in end as available and accepts the blend. On the rebuilt mix the follower never starts. Activation should flag the lost end.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: design
- cause: built-in mark availability is assumed regardless of timing
- confidence: sure

## An omitted voice can hide the loss of the actual target of a custom-mark anchor
- where: apps/playground/src/blits/anchor.ts:132 (losesAnchor)
- scenario: A finite voice tagged lead places peak. The next voice is also tagged lead, has no peak, and is omitted because its function patch expression fails to compile. A top-level follower uses a default-last query for peak on lead and starts at the valid voice's peak. Move that voice under a group using the owner picker. The guard uses the omitted voice as the old last match and concludes the anchor already had no target. The move succeeds and the follower cannot start because the valid target is no longer its sibling.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts, apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: target-loss checks count authored items left out of the mix
- confidence: sure

## A voice without the requested custom mark can mask a blend's anchor cycle
- where: apps/playground/src/blits/anchor.ts:206 (waitsOnSelf)
- scenario: In cue order, make an independent lead-tagged voice with no peak, then Intro, Accent, and Pulse. Give Intro and Accent the same role. Intro starts at the earliest peak of a lead-tagged voice. Pulse is also tagged lead, places peak, and starts with Accent. Before blending, Accent starts independently and Pulse supplies Intro's peak. Enable the blend and Accent inherits Intro's anchor, so Pulse now waits on Accent while Accent waits for Pulse's peak. The guard treats the first tagged voice as an independent answer and accepts the cycle, leaving the voices pending.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: time-based cycle checks count candidates lacking the requested mark
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/blend.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 4 findings, files read: 4 -->
