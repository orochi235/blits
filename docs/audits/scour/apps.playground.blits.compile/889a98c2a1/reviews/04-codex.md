## Editing the stage resets the booker's clock jump
- where: apps/playground/src/blits/events.ts:36 (EventLog)
- scenario: Enable the booker's own clock at rate 1, click jump, then edit the letter-stage text or grid dimensions. App replaces the Player to resize its columns. The replacement copies the old EventLog's tag but constructs a fresh jump offset, so bookings for the same host times lose the 500 ms shift. The booker's clock is supposed to retain that shift across rebuilds, as it does when a voice is edited on the same stage.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: clock state omitted from player handoff
- confidence: sure

## Bidirectional formatting marks take up visible stage columns
- where: apps/playground/src/blits/stage.ts:61 (subjectsOf)
- scenario: Paste mixed Hebrew and English text containing a right-to-left mark, for example an RLM followed by `שלום 12`. The mark is a separate grapheme, so it receives a subject, a column, and a position in the stagger order even though the canvas draws no glyph for it. The stage shows an extra blank cell and changes the spacing of the visible letters. The mark should influence bidirectional resolution without occupying a cell.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: formatting graphemes treated as drawable letters
- confidence: sure

## Glide bounds reject valid per-subject expressions
- where: apps/playground/src/blits/spec.ts:324 (patchOf)
- scenario: In a glide on `turn`, set `from` to 0, `velocity` to 2, and enter `(s) => [-1, 1 + s.col]` in the bounds field to let each column coast to a different upper limit. The field stores the expression as a valid MotionOption, and blits' GlideOptions accepts a per-subject pair, but the playground drops the voice with `opts.bounds: takes a number`. The expression should produce a validated bounds pair for each subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: glide bounds excluded from expression compilation
- confidence: sure

## Files read

apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/spec.ts
apps/playground/src/blits/stage.ts

<!-- done: 3 findings, files read: 6 -->
