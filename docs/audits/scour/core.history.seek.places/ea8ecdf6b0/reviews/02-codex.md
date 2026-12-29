## Placing the same subject on a new branch erases the old branch's position
- where: src/engine/history/seek/places.ts:242 (Places.place)
- scenario: With a branched history tape and mix-owned positions, place 'dot' in a later frame and put it at the center of an around ball. Seek to before the placement, then place 'dot' again to start a new branch and leave it unpositioned. Seek back again and switch the tape to the original branch. The new placement took the old reservation, kept both calls on it, and cleared its coordinates. Replaying the original branch finds the reserved index but its around weight is zero. The new placement should start unpositioned and the original branch should retain the position it already had.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: branch placements share one coordinate record for the same subject
- confidence: sure

## Grouped replay loses the recorded index of a NaN subject
- where: src/engine/history/seek/places.ts:46 (matchesPlace)
- scenario: Use a NaN numeric subject ID, as exercised by test/engine/history/seek/places.test.ts. After a sync, place it inside a taped Mix.call and save the returned index for a within finder. Seek before the call and forward through it. Store uses SameValueZero, but matchesPlace uses strict equality for the recorded primitive, so replay creates a different PlacementCall. The original reserved index is still held and seat cannot match it to the new call, so the callback gets a different index for the same subject. It should recover the original index.
- evidence: read
- severity: low
- fix:
- size: line
- cause: recorded placement matching disagrees with Store key equality
- confidence: sure

## Files read

src/engine/history/seek/places.ts

<!-- done: 2 findings, files read: 1 -->
