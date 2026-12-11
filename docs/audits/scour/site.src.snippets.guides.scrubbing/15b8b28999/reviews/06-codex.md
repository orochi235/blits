## Scrubbing listings advance their clocks through a background-tab gap
- where: site/src/snippets/guides/scrubbing/transport.ts:46 (frame)
- scenario: Switch tabs while the transport is playing, then return after several seconds. The next animation frame syncs against the old clock baseline, so both mixes advance through the entire gap and a finite cue may already be over. The site loop rebases on focus regain and settles both transport mixes on blur. The seek listing has the same clock jump at `seek.ts:29` when the slider was idle at blur, because `resume` returns before rebasing when `held` is false. That listing needs focus-aware rebasing with settling disabled to preserve the recorded future.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/scrubbing/seek.ts
- size: function
- cause: raw animation frames bypass focus handling
- confidence: sure

## The read-ahead listing creates a mix the debug panel cannot scrub
- where: site/src/snippets/guides/scrubbing/project.ts:14 (mix setup)
- scenario: Run the read-ahead example with the debug panel and try to seek the named `cards` mix. Its options provide no history or tape, so the engine's `checkSeek` refuses the seek. Forward `project` works without history, but the repository's site rule requires example mixes to keep history so the panel can seek them.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing history tape on the example mix
- confidence: sure

## Files read
site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts
<!-- done: 2 findings, files read: 3 -->
