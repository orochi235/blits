## Dot hops clicked while the panel holds an earlier time are missing from replay
- where: site/src/live/guides/scrubbing.ts:70 (dot click handler)
- scenario: Make a dot hop, then pause the mix with the panel and seek to before that hop. Click another dot. The guide still accepts clicks, so the new cue enters the live mix, but the hold suppresses tape writes while recorded calls lie ahead. The old future remains, and seeking back and playing through again omits the new hop. The guide promises that a dot click is recorded and replaces the future when made after seeking back.
- evidence: read
- severity: medium
- fix: site/src/live/guides/scrubbing.ts
- size: function
- cause: dot input stays enabled during a debugger hold
- confidence: sure

## The debugging guide can change the lamps without recording the change
- where: site/src/live/guides/debugging.ts:108 (Hop click handler)
- scenario: With the panel open, click Hop, then pause and seek to before that click. Click Hop again or click Stop idle while the panel still holds the mix. The handlers cue or fade voices immediately, but the hold suppresses their tape entries while the original click remains ahead. The readout can show a pending hop or fading idle voices that disappear when the panel seeks and replays the same interval. The controls should only apply changes that the panel can recover from history.
- evidence: read
- severity: medium
- fix: site/src/live/guides/debugging.ts
- size: function
- cause: voice controls ignore the debugger hold
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
