## The Marks table hides the distinction between an empty tag and no tags
- where: apps/playground/src/app/EventsPanel.tsx:292 (EventsPanel)
- scenario: Import two announced marks, one with `tags: [""]` and one with `tags: []`. Both Tags cells are blank, although enabling the booker's empty-tag filter distinguishes them. Joining also makes the imported single tag `"voice, group"` look like two separate tags. The Tags cell should preserve tag boundaries and show when the empty tag is present.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: line
- cause: comma join erases tag boundaries
- confidence: sure

## A boxed BigInt makes the entire sent payload unreadable
- where: apps/playground/src/app/EventsPanel.tsx:102 (eventText)
- scenario: Use the playground README's fn-patch `set.send(event)` recipe with `set.send({ beat: 3, count: Object(7n) })`. The boxed count passes the opaque-object check because `valueOf()` returns a primitive. JSON.stringify then rejects the BigInt wrapper and the table shows `[Unserializable event]`, losing even the beat. Sending primitive `7n` through the same path already renders the count.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: function
- cause: boxed BigInt bypasses primitive conversion
- confidence: sure

## Switching an imported negative scalar weight to signal and back turns a silent voice on
- where: apps/playground/src/app/WeightField.tsx:24 (numberOf)
- scenario: Import a composition with a voice whose weight is `-0.25`. The loader and engine accept finite scalar weights and the voice folds silently. In the voice panel choose Signal, which generates `() => -0.25`, then choose Number. The parser rejects the leading minus and replaces the authored weight with 1, making the voice fully audible or visible. The editor should preserve the weight it generated when switching back.
- evidence: read
- severity: low
- fix: apps/playground/src/app/WeightField.tsx
- size: line
- cause: constant parser excludes signed values emitted by the serializer
- confidence: sure

## Releasing one burst listener disables a second listener that is still active
- where: apps/playground/src/app/drafting.ts:180 (createBursts.listen)
- scenario: Call `listen()` twice on one Bursts instance during a handoff between owners, then dispose the first registration. Hold ArrowUp in a spinner through several commits while the second registration is active. The second registration still receives events, but the first cleanup set the shared `listening` flag to false, so each repeated step is recorded separately instead of one undo step on key release.
- evidence: read
- severity: low
- fix: apps/playground/src/app/drafting.ts
- size: function
- cause: shared listening flag fails to track overlapping registrations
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

<!-- done: 4 findings, files read: 9 -->
