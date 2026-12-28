## A fractional book-ahead edit can pin the default and create a redundant undo step
- where: apps/playground/src/app/EventsPanel.tsx:224 (EventsPanel)
- scenario: With book ahead unset and displaying 100 ms, edit it to 99.6 ms. The panel only treats the exact input 100 as unset, so withAhead rounds 99.6 to 100 and saves it explicitly. The display and booking stay the same, but the composition changes and stops following the default.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: default comparison precedes rounding
- confidence: sure

## The marks table hides the difference between an empty tag and no tag
- where: apps/playground/src/app/EventsPanel.tsx:292 (EventsPanel)
- scenario: Open a composition with one announced mark tagged with the empty string and another with no tags. Both marks show a blank tags cell, although enabling the booker's empty-tag filter selects only the first. A quoted or otherwise distinct display would show which one matches. The same join also makes a single imported tag containing a comma look like two tags.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: delimiter joining erases tag boundaries
- confidence: sure

## Symbol-keyed event fields disappear from the sent log
- where: apps/playground/src/app/EventsPanel.tsx:106 (eventText)
- scenario: Use the documented fn patch send call with `set.send({ [Symbol.for('beat')]: 3 })`, then send the same shape with value 4. Each row displays `{}`, the same as an empty payload. The serializer handles symbols as values, but JSON skips symbol-keyed fields before its replacer can see them.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: JSON property enumeration ignores symbol keys
- confidence: sure

## A wheel event can take over a still-held stepper button's undo burst
- where: apps/playground/src/app/drafting.ts:125 (createBursts)
- scenario: With a number field focused, hold its stepper button through several commits, then scroll over the focused field while continuing to hold the button. The wheel replaces `press` and subsequent button repeats are recorded under the wheel token. Releasing the button does not settle those repeats because `burst.press` no longer matches the pointer token. The held button's commits should still be attributed to that button and settle when it is released.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: wheel attribution overwrites the held pointer's attribution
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

<!-- done: 4 findings, files read: 9 -->
