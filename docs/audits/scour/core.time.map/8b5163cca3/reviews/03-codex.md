## An unremapped owner can date a future crossing before its reversing ramp
- where: src/engine/time/map.ts:23 (mixTime)
- scenario: At mix time 100 an unremapped group whose clock reads 100 ramps from +1 to −1 over 100 ms. Ask when its child's local coordinate 50 is reached. The group reads 50 again at mix time 250, but the unmarked path returns 50 by extrapolating the ramp's initial rate backward. This path feeds voice timing and anchored placement.
- evidence: read
- severity: medium
- size: function
- cause: directional crossing search is gated on a mark or remap
- confidence: sure

## A nested ramp's second turn is missing when its parent retraces it
- where: src/engine/time/map.ts:683 (turnsOf)
- scenario: Under a group that runs from local 0 to 200 and back to 0, leave an inner group's reversing ramp in its stint history with its zero-rate point at parent-local 100. The inner clock changes direction when the parent traverses that point in each direction. The trim code gets only the first forward visit as a split point, so a leg on the return can contain an unreported extremum. For example, a ramp from +1 to −1 over 200 local ms reads 0 at both ends and 50 at the turn. A return leg spanning it can make a descendant's stint look as if it never read the intervening times.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts, src/engine/time/trim.ts
- size: design
- cause: turn enumeration takes one forward crossing for each ramp
- confidence: sure

## The owner clock's retained zone omits the lower end of a backward traversal
- where: src/engine/time/map.ts:664 (ownerZone)
- scenario: A child runs at −1 under an owner running backward, so the child's elapsed time increases as the owner's decreases. For a child interval whose origin dates map to owner readings 80 and 40, with the child starting at owner time 80, the zone returned to stint trimming is approximately [80, 80]. The interval needs to include owner time 40 as well, since that clock reading dates the second end.
- evidence: read
- severity: medium
- size: line
- cause: lower bound takes the first endpoint and start only
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 3 findings, files read: 3 -->
