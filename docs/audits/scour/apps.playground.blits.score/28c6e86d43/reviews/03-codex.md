## A clip with a zero-length anchored end is drawn as a skipped span child
- where: apps/playground/src/blits/clip.ts:242 (placeFrom)
- scenario: Give a top-level 400 ms voice start 100 and an explicit end at 100 with no fade → blits ends it at its start, but the score labels it skipped and draws a full 400 ms pass. The skipped presentation is for a span fit that skips a child.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/score.ts
- size: function
- cause: coincident marks are used as an unconditional fit-skip test
- confidence: sure

## A reverse child's start link attaches to its visible entry instead of its start mark
- where: apps/playground/src/blits/clip.ts:238 (placeFrom)
- scenario: Put a 400 ms child at local 100 in a reverse owner cued at score 50 with seek 700, and anchor a sibling to the child's start → the child enters at score 250 and its start mark is at 650, but the arrow targets 250 because the clip exposes its entry as the start edge.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: drawn extent replaces anchor mark position
- confidence: sure

## A clipped reverse child can ignore a body drag toward its cue
- where: apps/playground/src/blits/score.ts:278 (startOf)
- scenario: Use a reverse owner at score 50 with seek 450 and a 400 ms child at local 100 → the raw entry is 0 and the drawn entry is 50. Drag the body to 75 → the edit changes the child's local start to 75, so the raw entry becomes 25 and the drawn body stays at 50. A local start of 25 would put the body at 75.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/clip.ts
- size: function
- cause: linear drag delta applied to a clamped entry
- confidence: sure

## Reverse playback omits the hold after running down to zero
- where: apps/playground/src/blits/clip.ts:158 (clipOf)
- scenario: Cue a finite reverse voice with freeze before → blits holds its first frame after running down to zero, but the score omits the trailing hatch. A reverse seek beyond the last pass with freeze after similarly needs a hatch on its leading held interval.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: voice-time freeze edges passed through as score-time edges
- confidence: sure

## A fitted group's hit and budget use the seek that the fit discarded
- where: apps/playground/src/blits/scoreHeaders.ts:46 (headerOf)
- scenario: Put an inner span with seek 200, a hit at local 100, and budget 500 into an outer span that lays it out from local zero at rate 1 → the inner header places the hit 100 ms before its start and budget 300 ms after it. The fit resets the pending child's elapsed time to zero, so those offsets should be +100 and +500 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/blits/score.ts
- size: function
- cause: header uses the saved seek instead of the fitted clock origin
- confidence: sure

## A positive seek hides voice hits that the player takes late
- where: apps/playground/src/blits/clip.ts:166 (clipOf)
- scenario: Cue a 400 ms voice at score 1000 with seek 200 and a hit at local 100 → the initial booker can take the hit late from score 900, but the relative ticks are rendered only from the clip body's start at 1000, so the score omits it. A group's header keeps the equivalent hit.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: relative clip ticks are clipped to the visible pass interval
- confidence: sure

## An unresolved voice anchor leaves its hits visible at fallback times
- where: apps/playground/src/blits/score.ts:117 (clipsOf)
- scenario: Compile a voice with start 100, an anchor waiting for an unannounced start mark, and a hit at local 50 → the voice has no placed start and the player has no scheduled hit, but the score draws a notch at 150. An unresolved group header already suppresses its hit notches.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: line
- cause: unresolved placement retains authored hit positions
- confidence: sure

## A simultaneous group end replaces a clip's earlier fade with a hard cut
- where: apps/playground/src/blits/score.ts:124 (clipsOf)
- scenario: Anchor a 1000 ms child and its owner to end at score 800. Give the child fade out 200 and the owner fade out zero → the child fades from 600 in blits, but its placed cut is overwritten by the group's cut at the same time, so the score shows it full until 800.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: line
- cause: equal cut times discard the child's fade
- confidence: sure

## No hatch silently keeps a group's inherited hatch
- where: apps/playground/src/blits/score.ts:244 (edited)
- scenario: Open the menu for a voice with no freeze of its own inside a group with freeze after. The menu checks Hatch after using the effective freeze, but choosing No hatch returns the original voice and the checked option and hatch stay unchanged.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: menu reads inherited freeze while edits address the local override
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts  
apps/playground/src/blits/keyed.ts  
apps/playground/src/blits/placed.ts  
apps/playground/src/blits/score.ts  
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 9 findings, files read: 5 -->
