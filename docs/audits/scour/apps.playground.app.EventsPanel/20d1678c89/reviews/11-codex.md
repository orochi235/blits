## A sent object with a data field named valueOf can lose its entire payload
- where: apps/playground/src/app/EventsPanel.tsx:86 (isOpaque)
- scenario: In the marks-and-hits preset's editable step, send `new (class Beat { pass = 1; valueOf = 'beat'; })()` instead of the plain pass object. Both own fields are JSON-readable, but the panel calls the string field as a function before checking those keys and displays `[Unserializable event]` for the whole payload.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: function
- cause: opaque-object check invokes a payload method before looking for enumerable fields
- confidence: sure

## The project-back slider can stop short of the history boundary
- where: apps/playground/src/app/ReadBack.tsx:74 (ReadBack)
- scenario: Pause between frame-length multiples with history from 0, for example at 110 ms. The native range has min 0, max 110, and a step of about 16.67. Its largest step-aligned value within that range is 100, so moving it all the way to the end can project at 10 ms instead of 0. The clamp in the projection only helps when the slider supplies the full reach.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: native range maximum can fall off the step grid
- confidence: likely

## Keyboard focus stays on the old slot after moving a fit step
- where: apps/playground/src/app/FitSteps.tsx:82 (FitRow)
- scenario: Set up three steps, tab to Move down on the first step, and press Space twice. The first press moves that step to the second position. The index key preserves the focused DOM button in the first position, so the second press moves the other step and undoes the first move. The focus should follow the moved step so the second press moves it to the third position.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FitSteps.tsx
- size: design
- cause: reorderable rows use positional React keys
- confidence: sure

## A held stepper's repeats can be recorded under a different held key
- where: apps/playground/src/app/drafting.ts:163 (createBursts)
- scenario: Hold a number field's stepper button until it repeats, then press and hold an arrow key on that field while keeping the button down. Keydown replaces the global press. Any stepper timer write before keyup inherits the key's identity, and releasing the key settles those pointer edits while the button is still down. The burst is supposed to follow the press that produced its writes.
- evidence: read
- severity: low
- fix: apps/playground/src/app/drafting.ts
- size: design
- cause: all writes inherit the most recent press rather than their initiating gesture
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
