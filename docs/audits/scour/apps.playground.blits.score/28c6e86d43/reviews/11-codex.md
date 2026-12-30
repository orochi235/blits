## The score offers a move that cannot move a clip under a stationary owner
- where: apps/playground/src/blits/score.ts:82 (clipsOf)
- scenario: Give a plain owner rate 0 and seek 200 ms, with an unanchored looping child starting at local 100 ms. The child shows at the owner's opening. The score enables its body drag and previews a later start, but startOf multiplies the requested displacement by the owner's zero rate, so releasing leaves the composition unchanged. The score should disable the body move when the owner clock cannot place the child at a different score time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: move availability ignores the owner clock
- confidence: sure

## A group fade truncated by its parent is drawn as a faster fade
- where: apps/playground/src/blits/scoreHeaders.ts:46 (headerOf)
- scenario: Give an outer owner a hard end at 600 ms and an inner owner a fade out of 400 ms starting at an anchored out at 400 ms, with a looping child keeping it active. The engine caps the inner end mark at 600 ms, although its fade from 400 ms has only reached its midpoint when the outer owner cuts it off. The header treats the capped end minus out as the fade duration and draws a 200 ms fade to zero. It should show the original slope through 600 ms and the cutoff there.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: capped end used as fade completion
- confidence: sure

## A joined end anchor is previewed as moving when its fixed member wins
- where: apps/playground/src/blits/score.ts:102 (endMoves)
- scenario: Give A long playback and an end anchor that waits for `all` of B's end and C's end. B starts with A and ends at 400 ms. C is independent and ends at 800 ms. Drag A 100 ms later. The engine still places A's end at 800 ms, but the score labels the cut as translating with A and previews it at 900 ms. The fixed winning member should keep the cut at 800 ms for this drag.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts, apps/playground/src/widgets/ScoreLanes/clip-edit.ts
- size: design
- cause: cycle detection used to decide how a resolved join moves
- confidence: sure

## An unresolved owner end anchor prevents extending its last member in the score
- where: apps/playground/src/blits/scoreHeaders.ts:41 (headerOf)
- scenario: Give an owner one 400 ms child and an end anchor waiting for a voice whose start still waits for an announcement. The engine projects the owner's end at 400 ms from its sole child, since no anchored end has been placed. The header treats that 400 ms as fixed merely because the owner has an authored end anchor. Dragging the child's right edge to add a pass is blocked at 400 ms, although setting the child to two passes extends the projected owner to 800 ms. The score should allow the resize while the projected end follows the child.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored anchor presence substituted for resolved end source
- confidence: sure

## Files read

apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 4 findings, files read: 4 -->
