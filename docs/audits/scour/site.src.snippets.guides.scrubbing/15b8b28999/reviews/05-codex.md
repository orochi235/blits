## Scrubber keeps its frame loop and window listeners after unmount
- where: site/src/snippets/guides/scrubbing/seek.ts:35 (frame)
- scenario: Use the listing in a view that removes its range input on navigation, then open the view again. The old callback still queues itself every frame and writes to the detached slider, and the window listeners keep the old slider and mix reachable. Each mount leaves another active loop and set of listeners behind. Unmounting should stop the loop and unregister its listeners.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: self-scheduling frame and listeners have no teardown
- confidence: sure

## Shared transport keeps syncing after its view is removed
- where: site/src/snippets/guides/scrubbing/transport.ts:48 (frame)
- scenario: Use the shared clock in a view with a Back button and remove the view on navigation. The pending frame still runs, schedules another, and holds the transport and both mixes even after their UI is gone. Reopening the view starts another transport and leaves the old one running. The frame loop should stop when its view is disposed.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/transport.ts
- size: function
- cause: self-scheduling frame has no cancellation
- confidence: sure

## The projection example's mix cannot be scrubbed from the debug panel
- where: site/src/snippets/guides/scrubbing/project.ts:14 (mix setup)
- scenario: Run the projection example and try to seek its named cards mix from the debug panel. The mix was created without history or a tape, so it cannot seek back. CLAUDE.md requires example mixes to have history for panel scrubbing even when their own controls do not need it.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/scrubbing/project.ts
- size: line
- cause: mix options omit history
- confidence: sure

## Returning to the transport example advances both mixes through the hidden interval
- where: site/src/snippets/guides/scrubbing/transport.ts:47 (frame)
- scenario: Switch to another tab during the drop and return several seconds later. The browser suspends animation frames in the background. The next sync counts the whole gap, so the drop and anchored flash may both have finished by the time the tab is visible again. The site's focus policy requires the example to stop and rebase on return, using settle: false to preserve the seek tape.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/scrubbing/transport.ts
- size: function
- cause: raw animation frame loop omits focus rebasing
- confidence: sure

## Returning to the scrubber after a tab switch consumes its previous history window
- where: site/src/snippets/guides/scrubbing/seek.ts:29 (frame)
- scenario: With the scrubber playing, leave the tab in the background for over ten seconds and return. The window blur handler exits because held is false, and the first animation frame back syncs across the entire absence. The previous ten seconds of visible playback fall outside the history window, so the slider can no longer reach that action. Under the site's focus policy, the clock should stop and rebase on return.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: blur only rebases an active scrub
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 5 findings, files read: 3 -->
