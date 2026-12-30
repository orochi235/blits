## A cut tied to an all-join moves in the drag preview even when its fixed branch sets the end
- where: apps/playground/src/blits/score.ts:107 (endMoves)
- scenario: Anchor a long clip's end to all of a short follower's end and a fixed sibling's end. Let the follower start with the long clip and finish at 400 ms, and the fixed sibling finish at 800 ms. Drag the long clip 100 ms later. The preview shifts its cut to 900 ms because the follower depends on its start. Blits still ends it at 800 ms, the later of 500 and 800 ms.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: using a cycle predicate to infer how a resolved join responds to a move
- confidence: sure

## An enclosing hard stop erases a subgroup's fade already in progress
- where: apps/playground/src/blits/scoreHeaders.ts:56 (headerOf)
- scenario: Give a subgroup an outgoing fade from 300 to 700 ms and give its enclosing group a hard end at 500 ms. Keep a looping member inside the subgroup. The subgroup header discards its own fade and draws full weight to 500 ms. Its weight should fall from 300 ms and reach the hard stop partway down the ramp.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: replacing the subgroup's fade with the enclosing group's fade whenever the enclosing group ends earlier
- confidence: sure

## A clip under a stopped group offers a move that always snaps back
- where: apps/playground/src/blits/score.ts:84 (clipsOf)
- scenario: Set an owner to rate 0 and seek to 600 ms, then give it an unanchored looping child active at that reading, as in the held-child fixture in score-placed.test.ts. The score lets the user drag the child's body to a later score time. On release startOf multiplies the movement by the owner's zero rate, so the clip snaps to its original position. A child held by a stopped owner has no later position on that clock and the score should disable the move.
- evidence: read
- severity: low
- fix:
- size: line
- cause: move locking checks anchors and spans but omits a stopped owner clock
- confidence: sure

## Removing a required key leaves it required in the result type
- where: apps/playground/src/blits/keyed.ts:12 (withKey)
- scenario: Use the helper's documented undefined-to-delete operation on a voice's required start field. withKey(voice, 'start', undefined).start.toFixed(0) typechecks with start still declared as a number, then throws because start was removed. The deletion result needs a type that reflects the missing key, or the helper needs to reject deleting required fields.
- evidence: read
- severity: low
- fix:
- size: design
- cause: casting the deletion branch back to the input type
- confidence: sure

## Files read

apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 4 findings, files read: 4 -->
