## The forecast requests a NaN timestamp from a fresh mix
- where: site/src/snippets/guides/scrubbing/project.ts:14 (top-level projection)
- scenario: Run the listing in order with a supplied card and drawGhost → the new mix has never synced, so m.now is NaN and the projection requests NaN instead of a mix time 500 ms ahead.
- evidence: read
- severity: medium
- size: line
- cause: reading the mix clock before its first sync
- confidence: sure

## The forecast example never gives the card any motion to project
- where: site/src/snippets/guides/scrubbing/project.ts:9 (top-level mix setup)
- scenario: Give the example a synced clock and a card → it still draws the sum channel’s neutral pose because the fresh mix has no cued voices. A reader following the example gets no future motion to preview.
- evidence: read
- severity: medium
- size: function
- cause: projecting an empty mix
- confidence: sure

## The scrubber offers times outside retained history
- where: site/src/snippets/guides/scrubbing/seek.ts:24 (frame)
- scenario: The first animation frame arrives at timestamp 500 → the mix is born at 500, but the slider offers times down to 0. Dragging to 0 throws in seek and leaves held set until a change event. After a rewind, the history floor can also stay above the slider’s computed minimum. The lower bound should follow m.horizon.
- evidence: read
- severity: medium
- size: line
- cause: deriving the lower bound from the current time instead of the seek horizon
- confidence: sure

## The scrubber can round away the mix’s current time
- where: site/src/snippets/guides/scrubbing/seek.ts:26 (frame)
- scenario: Use a normal range input with no step attribute and let the mix run from 500 to 516.6 ms while its earliest seekable time stays at 500 → the slider sanitizes the assigned value to 516 because its default step is 1 ms. The right endpoint cannot select 516.6 even though the mix can seek there.
- evidence: read
- severity: medium
- size: line
- cause: default range step quantizes fractional mix times
- confidence: sure

## The scrubber accepts seeks before the first sync
- where: site/src/snippets/guides/scrubbing/seek.ts:34 (input listener)
- scenario: Change the control before the first animation frame runs, for example while the page is waiting for its next frame → the listener sets held and seek throws because the mix has never synced. The control should become active once the first sync establishes a seekable time.
- evidence: read
- severity: low
- size: line
- cause: input enabled before clock initialization
- confidence: sure

## The transport’s back button throws during the first two seconds
- where: site/src/snippets/guides/scrubbing/transport.ts:43 (click listener)
- scenario: Click Back one second after the first sync → show.now minus 2000 is before the transport was born, so seek throws and neither mix moves. Repeated clicks can reach the same state after a successful rewind. The button should respect show.horizon and wait for the initial sync.
- evidence: read
- severity: medium
- size: line
- cause: unconditional seek to a time older than the transport can reach
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 6 findings, files read: 3 -->
