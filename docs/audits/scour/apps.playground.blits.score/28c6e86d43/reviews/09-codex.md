## A stationary voice can hide a pass that a staggered subject is holding
- where: apps/playground/src/blits/clip.ts:157 (clipOf)
- scenario: Pause a 400 ms key voice at seek 500 with a constant 200 ms stagger. Its subjects hold the frame at local 300, but the clip reports zero passes because playOf tests the undelayed 500 against 400. Conversely, at seek 100 with the same stagger it reports an infinite held pass even though no subject has reached its first frame.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: stationary pass visibility ignores subject delays
- confidence: sure

## A backward staggered clip falls back to a pass when every subject misses it
- where: apps/playground/src/blits/clip.ts:169 (clipOf)
- scenario: Set a finite 400 ms key voice to rate −1, seek 100, and stagger every subject by 200 ms. All subjects start below local zero and keep moving away from the pass. The empty stagger window leaves the unstaggered 100 ms pass on the score and supplies a loop stop for that same nonexistent interval.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: empty subject window treated as absent stagger
- confidence: sure

## A staggered forward clip can show zero passes while its subjects are playing
- where: apps/playground/src/blits/clip.ts:157 (clipOf)
- scenario: Start a single 400 ms key pass at seek 500 with a 200 ms stagger for every subject. Each subject is 300 ms into its pass at the cue, with 100 ms left, but the score reports zero remaining passes. Its spread also reports zero, so the stagger contributes no visible interval.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: forward play extent uses the unstaggered clock
- confidence: sure

## Hit notches disappear for a finite backward voice under a backward owner
- where: apps/playground/src/blits/clip.ts:359 (placeFrom)
- scenario: Give a group rate −1 and seek 1000, and cue a child at owner time 100 with rate −1, one 400 ms pass, and a hit at 50. The child's clock runs forward from 0 at score time 500, so the hit belongs at 550. The tick origin uses a default seek of 0 at the 900 ms cue, putting the notch at 950 and outside the clip. The pass window already uses the correct default seek of 400.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: line
- cause: hit origin omits the backward default seek
- confidence: sure

## A durationless backward child draws on the wrong side of its cue
- where: apps/playground/src/blits/clip.ts:251 (entryOf)
- scenario: Put a durationless function patch at owner time 200 with rate −1 under an owner starting at seek 1000 and running at −1. The engine gives the child an endless span and allows its negative local readings from score time 0 until the owner crosses the cue at 800. The score treats the child as having a zero lower bound and draws it from 800 onward.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: beginless detection excludes durationless function patches
- confidence: sure

## A child of a stationary owner is drawn using its seek instead of its held reading
- where: apps/playground/src/blits/clip.ts:247 (entryOf)
- scenario: Set an owner to rate 0 and seek 600. Give it a child at owner time 100 with rate 1, no seek, and one 400 ms pass. The owner holds the child at local 500, past the pass. The child's placed cue resolves to the owner's start, so entryOf exits without adjusting the initial clip, which shows the pass held indefinitely at local zero.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: zero effective rate discards the owner's initial clock offset
- confidence: sure

## A nested group can keep drawing after its reversing owner crosses its cue
- where: apps/playground/src/blits/scoreHeaders.ts:40 (headerOf)
- scenario: Set an outer owner to start at 500 with seek 600 and rate −1. Give it an inner owner starting at outer time 100 with seek 700 and rate −1, and put an endless forward voice in the inner owner. The outer clock crosses the inner group's cue at score time 1000, after which the engine stops reading the inner clock. The header sets the early entry but leaves the end open because the child's natural end is open. The positive effective child clock also supplies no cut, so both lanes extend past 1000.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts
- size: function
- cause: reverse entry is tracked without its corresponding exit
- confidence: likely

## A voice clip keeps rising after its anchored fade-out has begun
- where: apps/playground/src/blits/clip.ts:370 (placeFrom)
- scenario: Give a long voice a linear 1000 ms fade-in, a 400 ms fade-out, and an out anchor at 400. The engine reverses the fade at weight 0.4 at time 400. The clip sends both unadjusted slopes to the polygon, which peaks at about 0.57 at time 571. A group with the same settings already draws the turn at 400.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: voice clip does not carry the placed fade peak
- confidence: sure

## An enclosing end erases a subgroup's earlier fade reversal
- where: apps/playground/src/blits/scoreHeaders.ts:68 (headerOf)
- scenario: Give a subgroup a linear 1000 ms fade-in, a 400 ms fade-out and an out anchor at 400, with an enclosing group that ends abruptly at 700. The subgroup initially gets the correct peak of 0.4 at 400. Clipping the end deletes that peak and replaces the subgroup's fade with the enclosing group's zero fade, even between 400 and 700. Its header shows full weight there while the subgroup is already fading.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: enclosing cut replaces the earlier fade envelope
- confidence: sure

## A score drop can break a working blend by moving a motion voice into its span
- where: apps/playground/src/blits/score.ts:239 (applyEdit)
- scenario: Drop a top-level spring voice onto a finite key voice in an active blend owned by a span with order `together`. The score copies the blend's owner to the spring and accepts the edit if the blend has no shared current-value capture, shared mark conflict, or self-wait. The next compile rejects the spring as an unbounded span member and omits the entire blend. Both played before the drop.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/blend.ts
- size: function
- cause: blend join validates shared fields without validating the new owner's child constraints
- confidence: sure

## A skipped span member makes a different zero-length member look skipped
- where: apps/playground/src/blits/score.ts:100 (clipsOf)
- scenario: In a span with a skip fit, have one member skipped to meet the budget and a separate 400 ms finite member cued with seek 400. The second member has zero natural length and coinciding start and end without being skipped by the fit. The span-wide skip count makes placeFrom label it skipped and suppress its clip handles.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: aggregate skip count used as a per-member decision
- confidence: likely

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 11 findings, files read: 5 -->
