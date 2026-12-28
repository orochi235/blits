## A tagged announcement cannot be wired as the last occurrence of its tag
- where: apps/playground/src/blits/wire.ts:89 (queryForMark)
- scenario: Announce beat at 100 ms with tag accent, at 300 ms with tag accent, and at 500 ms without tags. Drag the 300 ms announcement to a voice's start. The editor refuses the drag even though a beat query with tag accent and resolver last selects exactly the dragged announcement when no voice answers the tagged query.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tag selection only checks first occurrence
- confidence: sure

## Renaming an ordinary voice can strand a follower's start anchor
- where: apps/playground/src/blits/blend.ts:192 (withVoice)
- scenario: Wire a follower's start to the end of a finite voice called intro, then rename intro to opening in the voice panel. The rename succeeds and leaves the follower waiting for intro. The corresponding group rename is refused while an unchanged anchor uses its old name, and a voice rename receives that protection only if the voice belongs to a blend.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: anchor protection gated on blend membership
- confidence: sure

## An omitted voice can block a blend that preserves an anchor's target
- where: apps/playground/src/blits/anchor.ts:132 (losesAnchor)
- scenario: In cue order, author a valid voice with role R, a voice tagged lead whose function patch has a syntax error, another valid voice with role R tagged lead and marking peak, then a follower anchored to peak of the last lead. Turn on the blend for R. The guard refuses because the regrouped order puts the broken voice after both blend members and it lacks peak. The compiler omits that voice in either order, so the follower would still resolve to the same peak.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts, apps/playground/src/app/BlendField.tsx
- size: design
- cause: anchor guard counts items the compiler omitted
- confidence: sure

## A voice without the requested custom mark can hide a circular start wire
- where: apps/playground/src/blits/anchor.ts:206 (waitsOnSelf)
- scenario: In cue order C, A, B, give C the tag lead without a peak mark, give A the same tag and a peak at 100 ms, and anchor B's start to peak of the earliest lead. A and C start independently. Now wire B's start to A's start. The check treats C's independent start as an escape, so it accepts the wire. C cannot supply peak, leaving B waiting on A's peak and A waiting on B's start.
- evidence: read
- severity: medium
- fix: src/engine/time/check.ts
- size: function
- cause: time-based cycle check counts candidates missing the mark
- confidence: sure

## The last-pass anchor preset can wait forever on a newly added voice
- where: apps/playground/src/blits/anchor.ts:421 (presetFault)
- scenario: Add two fresh voices and select “start when its last pass ends” for the second. The menu offers the preset because another voice exists. Fresh voices repeat forever, so the first has no coast mark and the second never starts. The preset should be unavailable for a source that never finishes its passes.
- evidence: read
- severity: low
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: preset availability ignores the selected source's playback
- confidence: sure

## Files read

apps/playground/src/blits/anchor.ts
apps/playground/src/blits/blend.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 5 findings, files read: 4 -->
