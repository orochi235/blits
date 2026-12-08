## Read-ahead listing projects from an unsynced clock
- where: site/src/snippets/guides/scrubbing/project.ts:14 (top level)
- scenario: Supply the declared card and drawing function and run the listing → it constructs a new mix and passes NaN to project because the live mix has never synced. The ghost receives the empty mix's base pose rather than a prediction 500 ms after a live frame. The example should project from a synced mix with card motion cued.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fresh mix used as a running mix
- confidence: sure

## Scrubber advertises times outside retained history
- where: site/src/snippets/guides/scrubbing/seek.ts:24 (frame)
- scenario: First sync at host time 800 ms, then drag to the displayed minimum 0 → seek throws because the mix was born at 800. After the window fills, the displayed minimum can also fall before the oldest retained frame, and after a rewind the transport's retention floor cannot move back with the slider. The minimum should track the mix's seek horizon.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inferred lower bound ignores actual history horizon
- confidence: sure

## Scrubber accepts input before history exists
- where: site/src/snippets/guides/scrubbing/seek.ts:32 (input listener)
- scenario: An enabled scrubber fires input before the first scheduled animation frame → the listener sets held and seek throws because the mix has never synced. The frame then skips sync until a change event clears held. The control should wait for its first synced range.
- evidence: read
- severity: low
- fix:
- size: function
- cause: input enabled before clock initialization
- confidence: sure

## Back button can seek before retained transport history
- where: site/src/snippets/guides/scrubbing/transport.ts:43 (click listener)
- scenario: Click a second after the first sync, or click again after rewinding to within two seconds of the history horizon → seek throws instead of rewinding as far as history permits. A click before the first sync also throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unchecked rewind target
- confidence: sure

## Default range stepping rounds the displayed mix time
- where: site/src/snippets/guides/scrubbing/seek.ts:26 (frame)
- scenario: Use a normal range input with no step attribute. When the minimum is 0 and the clock is at 811.6 ms, assigning the clock time to the thumb is sanitized to 811 ms, the highest whole step inside the range. The control cannot represent the time it is meant to display or seek to. Set the range step to any, as the live scrubbing demo does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: default integer range step
- confidence: sure

## Transport cues can finish before the first displayed frame
- where: site/src/snippets/guides/scrubbing/transport.ts:31 (top level)
- scenario: Supply a 300 ms drop and a 200 ms flash and mount the example one second after navigation. The unanchored drop is cued at mix time 0, and the first sync advances to the page's frame timestamp of about 1000 ms, already past the drop. The opening cue should start on the initialized transport clock so the sequence can be seen from its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: implicit cue start before first sync
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 6 findings, files read: 3 -->
