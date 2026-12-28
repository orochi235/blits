## Releasing the scrubber drops still-recorded future time from the slider
- where: site/src/snippets/guides/scrubbing/seek.ts:36 (frame)
- scenario: Play to 8 s, drag back to 3 s, release, and immediately grab the slider again. The first resumed frame sets the slider maximum near 3 s, so the user cannot scrub back to 8 s until playback reaches it again, even though the tape still holds that future. The slider should keep the recorded upper endpoint until playback passes it or a new branch replaces it, as the live scrubbing demo does.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: playback position used as recorded upper bound
- confidence: sure

## The scrubber listing bypasses the site's panel-aware frame and input handling
- where: site/src/snippets/guides/scrubbing/seek.ts:28 (frame)
- scenario: Use the listing in the site's live demo and pause the mix with the debug panel. The slider stays enabled and accepts input while the engine defers its seek until the panel releases the mix. The demo should disable that control during the panel hold through the shared timeline helper. The listing also updates slider state inside its sync loop and directs the reader to draw in the input handler, bypassing the repository's required paint path for panel seeks.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: direct frame and slider listeners bypass demo and timeline helpers
- confidence: sure

## The transport listing stops on blur without settling its mixes
- where: site/src/snippets/guides/scrubbing/transport.ts:53 (frame)
- scenario: Switch tabs while the anchored drop or flash is in progress. The listing stops syncing immediately and freezes both voices at their current contribution. The site's demo contract calls for the transport loop to settle both mixes by ramping their gains down over 400 ms, then ramping them back up on focus.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: manual focus gating bypasses transport settle handling
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 3 findings, files read: 3 -->
