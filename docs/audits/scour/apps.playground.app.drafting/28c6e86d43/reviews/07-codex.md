## The project-back slider offers a range it cannot display
- where: apps/playground/src/app/ReadBack.tsx:38 (ReadBack)
- scenario: Pause at the start of a score and drag the enabled project-back slider. The slider offers up to one frame of lookback, but the displayed value and projection always clamp to zero. In the first partial frame the same slider advertises a full frame even though only part of it is available. Its range and availability should reflect how far back the readout can go.
- evidence: read
- severity: low
- size: line
- cause: slider range and projection clamp use different bounds
- confidence: sure

## Event payloads with different collection contents look identical
- where: apps/playground/src/app/EventsPanel.tsx:88 (eventText)
- scenario: Use the documented fn patch send call with an ordinary Map payload such as `set.send(new Map([['beat', 3]]))`, then send one with value 4. Both sent rows show `{}`. The diagnostic should display the entries or indicate that their contents could not be rendered.
- evidence: read
- severity: low
- size: function
- cause: JSON stringify ignores Map and Set entries
- confidence: sure

## Returning a draft to its original value can leave Undo enabled
- where: apps/playground/src/app/edits.ts:29 (set)
- scenario: With a fresh numeric history as in the playground's edits tests, draft 2 from 1, draft 1, then settle. The last draft notifies the subscriber while canUndo is true. Settling clears the held draft, making canUndo false, but emits no notification, so a subscribed Undo control can keep showing the old state.
- evidence: read
- severity: low
- size: line
- cause: settling a no-op clears the undo baseline silently
- confidence: sure

## Unmounting mid-edit leaves a burst timer and window handlers active
- where: apps/playground/src/app/drafting.ts:78 (settleOnEnd)
- scenario: Start a spinner edit and unmount the playground before the release event. The timer and window listeners retain the old composition edits and can still call settle, which emits to the retired React state setter. They should be disposed with the editor.
- evidence: read
- severity: low
- fix: apps/playground/src/app/drafting.ts, apps/playground/src/app/useComposition.ts
- size: function
- cause: burst cleanup is tied only to gesture events and the idle timeout
- confidence: sure

## A held spinner key can create multiple undo steps
- where: apps/playground/src/app/drafting.ts:99 (settleOnEnd)
- scenario: With the operating system's initial key repeat delay set above one second, hold ArrowUp in a numeric weight or fit-cap field until it repeats and then release it. The idle timer records the first increment before any repeat arrives, and keyup records the subsequent increments. One undo leaves the first increment applied even though all increments came from the same hold.
- evidence: read
- severity: low
- size: function
- cause: idle timeout also settles gestures with a key still down
- confidence: sure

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

<!-- done: 5 findings, files read: 9 -->
