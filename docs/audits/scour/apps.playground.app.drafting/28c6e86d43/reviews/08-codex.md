## The booker demo keeps a second clock outside blits
- where: apps/playground/src/app/EventsPanel.tsx:215 (EventsPanel)
- scenario: Enable “own clock” and click “jump 500 ms.” The control advances an offset in EventLog, whose clock callback computes host time times rate plus that offset. Seeking the playground transport back leaves the accumulated jump in force. CLAUDE.md requires demos to keep time and change playback through blits.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/events.ts, apps/playground/src/blits/player.ts
- size: design
- cause: booker rate and jump state live outside the transport
- confidence: sure

## The marks table makes same-named announcements on different scores indistinguishable
- where: apps/playground/src/app/EventsPanel.tsx:248 (EventsPanel)
- scenario: Author two announcements called “beat” at 500 ms with the same tags, one on score A and one on score B. The engine reports their different scores and anchors can target either, but the table renders two identical rows. The display should preserve the score that distinguishes them.
- evidence: read
- severity: low
- size: function
- cause: displayed mark rows omit the score
- confidence: sure

## Structured event payloads lose Map and Set contents in the display
- where: apps/playground/src/app/EventsPanel.tsx:82 (eventText)
- scenario: In a playground patch, send a payload such as { notes: new Map([['lead', 60]]) }. The sent table prints {"notes":{}} because JSON.stringify never visits Map entries. It displays the same text for the populated and empty Map instead of showing the emitted data. Sets have the same problem.
- evidence: read
- severity: low
- size: function
- cause: JSON object serialization omits collection entries
- confidence: likely

## The project-back slider offers times it cannot select at the start of playback
- where: apps/playground/src/app/ReadBack.tsx:65 (ReadBack)
- scenario: Pick a subject while the score is paused at 0 ms, then move the project-back slider to its end. It offers FRAME milliseconds and records that choice in ago, but back is clamped to zero so the thumb and reading return to zero. The control should expose only the usable interval, with no movement available at the start.
- evidence: read
- severity: low
- size: line
- cause: slider maximum exceeds the available backward interval
- confidence: sure

## Keyboard users can be unable to reach rows inside the event tables
- where: apps/playground/src/app/EventsPanel.tsx:125 (Table)
- scenario: With enough recorded events to overflow the 180 px region, tab through the panel in Safari using only the keyboard. The section and its static, unsortable rows offer no tab stop, so keyboard focus cannot enter the scroll region to reach the remaining rows.
- evidence: read
- severity: low
- size: line
- cause: scroll region has no focus target
- confidence: likely

## A constant weight changes when switched back to number
- where: apps/playground/src/app/WeightField.tsx:47 (WeightRow)
- scenario: Set a voice's weight to 0, switch its form to signal, then switch it back without editing the generated `() => 0` expression. The voice gets weight 1 and starts contributing. A round trip through the two forms of the same constant should preserve its value.
- evidence: read
- severity: low
- size: function
- cause: switching to number always writes 1
- confidence: sure

## An unrelated key splits a single held spinner into multiple undo steps
- where: apps/playground/src/app/drafting.ts:33 (keydown gesture tracking)
- scenario: Hold the pointer on a weight spinner until it repeats, then press and release Shift while keeping the pointer down and let it repeat again. The key replaces the pointer gesture, and keyup cannot restore the pointer gesture. The next repeat settles the prior draft and starts another, so one undo no longer rolls back the whole hold.
- evidence: read
- severity: low
- size: function
- cause: keyboard events overwrite the active pointer gesture
- confidence: sure

## Re-evaluating the drafting module accumulates window listeners
- where: apps/playground/src/app/drafting.ts:29 (module initialization)
- scenario: Keep the playground open under Vite and apply hot updates that re-evaluate drafting.ts while preserving the page. Each evaluation installs a fresh set of anonymous window capture listeners and keeps the old gesture state reachable. Repeated accepted updates accumulate listener sets.
- evidence: read
- severity: low
- size: function
- cause: permanent window listeners lack module cleanup
- confidence: likely

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
apps/playground/src/app/edits.ts
apps/playground/src/app/ms.ts
apps/playground/src/app/useComposition.ts
<!-- done: 8 findings, files read: 9 -->
