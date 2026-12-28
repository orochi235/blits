## Upcoming marks break the Events table's documented newest-first order
- where: apps/playground/src/app/EventsPanel.tsx:72 (marksNear)
- scenario: Open “marks and hits” before the announced beat at 3000 ms. The Marks table puts elapsed marks above the beat and then lists upcoming marks in ascending order. The README's Events row promises newest first.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: window selection concatenates rows in two sort orders
- confidence: sure

## A boxed BigInt hides all the other fields in a sent event
- where: apps/playground/src/app/EventsPanel.tsx:90 (eventValue)
- scenario: In the “marks and hits” count voice's step editor, change the payload to `set.send({ pass: st.pass, counter: Object(BigInt(st.pass)) })`. The boxed value bypasses the primitive BigInt formatter and the opaque-object check, so JSON.stringify throws and the panel shows “[Unserializable event]” in place of both fields.
- evidence: read
- severity: low
- fix:
- size: function
- cause: JSON conversion handles primitive BigInt only
- confidence: sure

## The project-back slider can stop short of the oldest available frame
- where: apps/playground/src/app/ReadBack.tsx:74 (ReadBack)
- scenario: Pause at 507 ms with history back to 0, then drag the native project-back range to its far edge. With a step of 1000/60 ms from a minimum of 0, the last valid stop is 500 ms. The resulting projection is at 7 ms even though the control offers 507 ms and the mix can read 0 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slider maximum falls between step increments
- confidence: sure

## A held spinner button's repeat can be recorded under a concurrently held key
- where: apps/playground/src/app/drafting.ts:163 (createBursts)
- scenario: Hold a numeric Weight field's stepper button, then press and hold an arrow key in the field while the button still repeats. A keydown selects its press globally, and the stepper's timer-driven commits do not send another pointerdown. The following button commits use the key's press, so releasing the key settles button changes while the button is still held.
- evidence: read
- severity: low
- fix:
- size: design
- cause: burst writes use the last observed press without identifying the source of the write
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
