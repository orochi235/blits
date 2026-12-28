## Changing the stage resets the booker's jumped clock
- where: apps/playground/src/blits/events.ts:36 (EventLog)
- scenario: Enable the booker's own clock and click jump, then change the number of stage columns. App creates a replacement Player that carries over the old player's playback and tag but starts with a new EventLog. Subsequent booking times lose the 500 ms offset, even though the booker's own clock is supposed to carry its jumps across rebuilds. A voice edit that rebuilds the existing Player keeps the offset.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: clock offset omitted from player handoff
- confidence: sure

## Glide bounds expressions never reach the motion patch
- where: apps/playground/src/blits/spec.ts:324 (patchOf)
- scenario: In the offset glide's bounds field, enter `(s) => [[-10 - s.col, -20], [10 + s.col, 20]]` to give each column its own travel limits. The editor stores an Expr, as documented for motion options, and blits' GlideOptions accepts a per-subject bounds function. The playground rejects it with "takes a number" even though the same pair is accepted as a literal.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: function
- cause: expression validation omits glide bounds
- confidence: sure

## Pasted direction marks take up visible stage cells
- where: apps/playground/src/blits/stage.ts:62 (subjectsOf)
- scenario: Paste Hebrew text containing a right-to-left mark, such as `של\u200fום`, into the letters stage. The mark should influence bidi ordering without occupying a column, as in browser text. It becomes a fifth subject instead, leaving an empty cell and changing the visible letters' normalized positions and stagger indices.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: bidi formatting controls kept as stage subjects
- confidence: sure

## Files read

apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/spec.ts
apps/playground/src/blits/stage.ts

<!-- done: 3 findings, files read: 6 -->
