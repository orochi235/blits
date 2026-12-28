## An explicitly selected event tag is lost when filtering is toggled off and on
- where: apps/playground/src/app/EventsPanel.tsx:219 (EventsPanel)
- scenario: In the marks and hits preset, enable the tag filter and type `sound`. Turn the filter off to see all events, then turn it back on. It now books and drains the empty tag, even though the last selected tag was `sound`. The checkbox should switch whether the selected tag is applied and leave the selection available when re-enabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the active filter doubles as the tag field's selection
- confidence: sure

## Fractional book-ahead edits can store a value that is supposed to follow the default
- where: apps/playground/src/app/EventsPanel.tsx:224 (EventsPanel)
- scenario: From a composition whose book-ahead is 200 ms, type 100.1 ms in the book-ahead number field. The panel only recognizes an exact input of 100 as unset, but `withAhead` rounds 100.1 to 100. The saved composition now pins 100 ms even though the panel says a value equal to blits' default is kept unset.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: default comparison happens before rounding
- confidence: likely

## Sent errors lose their own event fields
- where: apps/playground/src/app/EventsPanel.tsx:98 (eventValue)
- scenario: An fn patch uses the documented `set.send(event)` call with `Object.assign(new Error('late'), { at: 500, pass: 2 })`. The sent table shows only `Error: late`. The `at` and `pass` fields are ordinary enumerable event data and should remain visible alongside the error's name and message.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the error special case replaces the whole payload with a string
- confidence: sure

## The project-back slider can stop short of the oldest available reading
- where: apps/playground/src/app/ReadBack.tsx:74 (ReadBack)
- scenario: Pause with 25 ms of history available, as after an irregular playback frame. The range has a maximum of 25 and a native step of about 16.667 starting from zero. Moving its thumb to the far end or pressing End can select only about 16.667 ms back. The slider should reach the actual oldest time, 25 ms back, even when the recorded interval does not end on a frame-sized step.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slider step does not divide its available range
- confidence: likely

## A wheel step can take over an active pointer repeat's undo grouping
- where: apps/playground/src/app/drafting.ts:125 (createBursts)
- scenario: In a focused weight or fit-cap number field, hold a stepper button until it repeats and scroll the wheel over the same input before releasing the button. The wheel replaces `press` while the pointer remains in `held`. Each later button repeat now joins the wheel's undo step. Releasing the pointer cannot settle those repeats, since the active burst belongs to the wheel. A pointer repeat should be recorded with the button gesture that emitted it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one current press is used for writes from overlapping input sources
- confidence: likely

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/PanelTabs.module.css
apps/playground/src/app/PanelTabs.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
apps/playground/src/app/ms.ts

<!-- done: 5 findings, files read: 9 -->
