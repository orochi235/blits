## Switching the booker tag erases events the current mix already sent
- where: apps/playground/src/blits/events.ts:66 (EventLog.retag)
- scenario: While playing a function patch whose `at` calls `set.send("beat")`, switch the Events panel from all tags to the voice's own tag → `retag` calls `attach`, which replaces both log arrays even though the mix has not rebuilt. Previously drained events that match the new tag disappear and cannot be recovered from the mix. The documented log keeps its latest 200 entries and starts over on a rebuild.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subscription change reuses rebuild reset
- confidence: sure

## Bidirectional formatting marks occupy visible stage cells
- where: apps/playground/src/blits/stage.ts:61 (subjectsOf)
- scenario: Paste mixed Hebrew and English with an embedded left-to-right mark, such as `שלום\u200e ABC` (with an actual U+200E), into the letters stage → the mark influences bidi resolution and also gets a subject, a column and a hit area. The visible letters are spaced across an extra empty cell, and staggering by index counts that cell. A browser uses the mark to resolve direction without giving it any width.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: formatting graphemes treated as visible cells
- confidence: sure

## Non-unit booker rates schedule ahead at the wrong clock time
- where: apps/playground/src/blits/events.ts:48 (EventLog.attach)
- scenario: Set the Events panel's own clock to 2× and announce a mark at host time 100 ms with the default 100 ms read-ahead → at the initial sync at 0 the booker displays the mark at outside time 100 ms. The configured clock reaches 100 at host time 50 ms and reads 200 when the mark is due. Scaling the clock callback alone changes the reading now, while the engine's offset estimator still adds the unscaled host interval for every future booking.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts, src/types/place.ts
- size: design
- cause: rate-scaled readings use a unit-slope timestamp mapping
- confidence: sure

## The booker's clock jumps backward on a stage edit
- where: apps/playground/src/blits/events.ts:36 (EventLog)
- scenario: Enable the own clock, click Jump, then edit the stage text or grid dimensions → the app creates a replacement Player at the old playhead. The fresh EventLog starts with a zero jump offset, so the new booker's clock and booking timestamps lose the 500 ms jump. The same clock is intended to survive a rebuild.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: clock offset omitted from player handover
- confidence: sure

## Glide rejects valid per-subject bounds expressions
- where: apps/playground/src/blits/spec.ts:324 (patchOf)
- scenario: In the glide's bounds editor, enter `s => [[-20 - s.col, -10], [20, 10]]` for an offset glide → the editor produces an expression and the compiler rejects it with “takes a number,” leaving the voice out of the mix. The README describes expressions for motion options, and blits accepts a function returning a bounds pair for each subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-subject bounds omitted from expression dispatch
- confidence: sure

## Files read

apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/spec.ts
apps/playground/src/blits/stage.ts

<!-- done: 5 findings, files read: 6 -->
