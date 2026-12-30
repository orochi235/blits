## A replacement plot does not suppress a grouped placement of a NaN subject
- where: src/engine/history/seek/places.ts:46 (matchesPlace)
- scenario: Use the numeric NaN subject exercised by test/engine/history/seek/places.test.ts, place it inside a taped Mix.call, and replace the plot with a list that omits it. Seek behind the call and play it again. The replacement marked the original placement superseded, but matchesPlace compares the keys with ===, so replay places the omitted subject again. Its index should remain absent under the replacement plot, just as it does for any other numeric key.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality for a SameValueZero key
- confidence: sure

## Replaying a drop made before a replacement plot removes the newly plotted subject
- where: src/engine/history/seek/places.ts:207 (set)
- scenario: Plot A in a taped mix, sync two frames, drop A, then plot A again with new coordinates and sync a third frame. Seek to the first frame and play through the third. The replacement plot clears the parked record but the old drop can still replay against the replacement index. The mix loses A's position even though the replacement plot installed A after that drop and A was present in the original third frame. A read ahead across the same drop likewise masks A.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: design
- cause: plot replacement clears drop history without superseding recorded drops
- confidence: sure

## Files read

src/engine/history/seek/places.ts

<!-- done: 2 findings, files read: 1 -->
