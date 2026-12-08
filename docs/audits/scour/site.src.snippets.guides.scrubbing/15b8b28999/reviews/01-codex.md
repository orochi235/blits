## Reading ahead from the snippet's fresh mix projects at NaN
- where: site/src/snippets/guides/scrubbing/project.ts:14 (module scope)
- scenario: Use the mix created in the snippet and run the ghost example → the transport has never synced, so m.now + 500 is NaN and the projection has a NaN timestamp instead of a time 500 ms ahead of a live frame.
- evidence: read
- severity: medium
- size: function
- cause: projection before the first sync
- confidence: sure

## The scrubber can offer history that has already been discarded
- where: site/src/snippets/guides/scrubbing/seek.ts:24 (frame)
- scenario: Play to 20 seconds, scrub back to 12 seconds, and release → the next frame advertises 2 seconds as the minimum, although the transport retained its 10-second history floor from before the rewind. Dragging to the new minimum throws instead of seeking within the retained history.
- evidence: read
- severity: medium
- size: line
- cause: slider minimum ignores the mix horizon
- confidence: sure

## The scrubber accepts input before seeking is initialized
- where: site/src/snippets/guides/scrubbing/seek.ts:32 (input listener)
- scenario: Dispatch input on the existing range control before the first animation frame → the handler sets held and calls seek on an unsynced mix, which throws. The pending frame then skips the first sync until a change event clears held.
- evidence: read
- severity: low
- size: function
- cause: input enabled before the first sync
- confidence: sure

## A default range input quantizes fractional mix times
- where: site/src/snippets/guides/scrubbing/seek.ts:26 (frame)
- scenario: Use an ordinary range input with its default step of 1 and sync to 16.7 ms with min at 0 → assigning 16.7 is sanitized to a step-aligned value, so the slider cannot represent the live time exactly. With other fractional bounds, a step-aligned value can also fall short of the advertised endpoint during a scrub.
- evidence: read
- severity: low
- size: line
- cause: range step left at the browser default
- confidence: sure

## The back button throws when less than two seconds can be rewound
- where: site/src/snippets/guides/scrubbing/transport.ts:43 (click listener)
- scenario: Click Back one second after the first sync, or click repeatedly until less than two seconds remain before the retained history floor → show.now - 2000 is outside seekable history and seek throws. The button should stop at the oldest reachable time or be unavailable when its requested jump cannot be made.
- evidence: read
- severity: medium
- size: function
- cause: rewind target ignores the transport horizon
- confidence: sure

## Files read
site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 5 findings, files read: 3 -->
