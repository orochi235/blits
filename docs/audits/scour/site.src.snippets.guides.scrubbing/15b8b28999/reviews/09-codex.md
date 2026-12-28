## A second drag cannot reach the still-recorded future
- where: site/src/snippets/guides/scrubbing/seek.ts:36 (frame)
- scenario: Let the mix reach 8 seconds, drag to 3 seconds, release, and grab the thumb again on the next frame. The frame sets the slider maximum to the current playhead near 3 seconds, so the user cannot scrub back up to the still-recorded 8-second point. The slider should keep reaching the end of the recording while that future remains on tape, as the guide's live scrubber does.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: playhead used as the end of recorded history
- confidence: sure

## The scrubber freezes on blur without settling the mix
- where: site/src/snippets/guides/scrubbing/seek.ts:29 (frame)
- scenario: Switch windows with an active voice mid-motion in the scrubber example. The next frame skips sync immediately, leaving the mix frozen at its active gain until focus returns. CLAUDE.md requires the demo to settle its mix to rest over 400 ms on focus loss and bring it back on focus.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: manual focus pause bypasses loop settling
- confidence: sure

## The transport example freezes both mixes on blur without settling them
- where: site/src/snippets/guides/scrubbing/transport.ts:54 (frame)
- scenario: Switch windows while the drop is playing. The frame immediately stops syncing the transport, leaving the letter and lamp mixes at their active gain and resuming from there on focus. CLAUDE.md requires a transport demo to pass its member mixes as settle targets so they can fade out and back in.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/transport.ts
- size: function
- cause: manual focus pause bypasses member settling
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 3 findings, files read: 3 -->
