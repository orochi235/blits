## A book-ahead edit can display the default while storing an override
- where: apps/playground/src/app/EventsPanel.tsx:224 (EventsPanel)
- scenario: Enter 100.4 ms in book ahead. The panel compares the raw value to 100, then withAhead rounds it to 100 and stores an explicit override. The control shows 100 ms, just as it does for an unset value, but a saved composition from this edit will keep 100 when the playground default changes.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: default comparison precedes rounding
- confidence: sure

## The project-back slider can stop short of the oldest history it advertises
- where: apps/playground/src/app/ReadBack.tsx:74 (ReadBack)
- scenario: Seek a running score with retained history to 105 ms after its horizon. Read Back sets a native range maximum of 105 and a step of about 16.667 from zero. The largest selectable step is 100 ms, so dragging to the end or pressing End cannot select the advertised oldest reading through the slider.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: slider maximum is off the step grid
- confidence: sure

## Marks with different tag filters can display the same tags
- where: apps/playground/src/app/EventsPanel.tsx:292 (EventsPanel)
- scenario: Import one mark with tags ["lead", "sound"] and another with ["lead, sound"]. Both rows display "lead, sound", but the booker filter for "lead" matches only the first mark. The tags column needs to preserve the boundaries of the tags it lists.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: line
- cause: unescaped separator in tag display
- confidence: sure

## A sent Error payload loses its cause and other diagnostic fields
- where: apps/playground/src/app/EventsPanel.tsx:98 (eventValue)
- scenario: In an authored fn patch's step, call set.send({ error: new Error("Could not play", { cause: "missing sample" }) }), using the same step event path as the marks and hits preset. The sent row displays only "Error: Could not play". A different underlying cause produces the same row, even though the event contains the detail needed to distinguish the failures.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: function
- cause: Error payloads are reduced to String(error)
- confidence: sure

## Overlapping subscriptions can disable spinner burst tracking early
- where: apps/playground/src/app/drafting.ts:180 (createBursts.listen)
- scenario: Call listen twice on one recorder while replacing a subscription, then dispose the first handle. The browser deduplicates each listener by callback and capture, so the first abort removes the shared listeners, and its cleanup also sets listening to false. Holding a spinner key with the second subscription still active now records each repeat as its own undo step.
- evidence: read
- severity: low
- fix: apps/playground/src/app/drafting.ts
- size: function
- cause: subscriptions share callbacks and one listening flag
- confidence: sure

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
