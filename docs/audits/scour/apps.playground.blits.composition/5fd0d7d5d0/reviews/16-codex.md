## An end anchor makes a voice draw passes even when its target reaches no subjects
- where: apps/playground/src/blits/clip.ts:101 (enters)
- scenario: On a one-row stage, cue a 1000 ms voice targeting `s => s.row === 1` and set its End anchor to 500 ms. Timing has no `shows` because no subject matches, but still has a nonempty nominal `plays`. The anchor fallback uses that interval to draw a bar up to 500 ms. The same target without the anchor is correctly drawn with no bar.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cut fallback conflates no matching subjects with an immediate end
- confidence: sure

## A fitted clip snaps its end using the rate from before the edit
- where: apps/playground/src/blits/clip.ts:180 (stopsOf)
- scenario: Put a two-pass voice with 400 ms passes and `faster: 2` in a 600 ms span. The span speeds it up so the score shows 300 ms per pass. Drag the end left by 300 ms to the one-pass stop. Recompiling after the edit removes the need to speed up the child, so the resulting one-pass clip ends at 400 ms instead of the 300 ms preview. The whole-pass shortcut has no way to account for the new fit, and the alternate timing calls also keep the current fit.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: design
- cause: loop stops reuse the current fitted clock
- confidence: sure

## A voice that reaches no subjects can show a freeze hatch across the score
- where: apps/playground/src/blits/clip.ts:292 (clipOf)
- scenario: On a one-row stage, cue a finite voice targeting `s => s.row === 1` and set Freeze to After. The clip correctly has no body because the target matches nobody, but it retains the freeze-after flag. The score draws the hatch from the empty clip's start across the rest of the score even though there is no last frame to hold.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: line
- cause: freeze extents survive an empty clip
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 5 -->
