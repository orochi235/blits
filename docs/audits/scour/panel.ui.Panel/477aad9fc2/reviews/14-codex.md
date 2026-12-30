## The history note keeps the old duration after the mix shortens its history
- where: packages/panel/src/ui/Panel.tsx:285 (Notes)
- scenario: Open the panel on a mix with a 10-second tape, let the mix accumulate history, then set its public historyMs to 2000 and keep syncing. The watch entry reports the new length and the hold readings can reflect the new seek reach, but the note keeps displaying 10 s. The agent snapshots history in the mix list and does not refresh that list for a history-only change. The note should show the configured 2 s window.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: the mix-list invalidation omits history metadata
- confidence: sure

## A dropped mix's own grid is described as a shared transport grid
- where: packages/panel/src/ui/Clock.tsx:188 (GridSelect)
- scenario: Put a mix with a 40 ms per-mix grid on an ungridded transport and drop it without closing it. Select that mix. The watcher returns canSetGrid false because it is dropped, while the grid is still 40 ms. The disabled menu attributes that grid to the transport and says it applies to every mix there. It should explain the dropped state or use a reason that does not claim the grid is shared.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Clock.tsx
- size: line
- cause: grid ownership is inferred from the grid interval and editability
- confidence: sure

## Detaching the panel during a drag can leave all future drags blocked
- where: packages/panel/src/ui/place.ts:211 (usePlace)
- scenario: Start dragging the floating panel, remove its host from the document without unmounting React, let go, then reinsert the host. The browser releases capture when the target is detached and directs lostpointercapture for a disconnected target to the document. The handler is attached only to the target, and the layout check only tests containment inside el, which still contains the drag surface throughout the detach. dragging.current stays set, so later presses cannot start another drag. Reinsertion should restore a draggable panel.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts
- size: function
- cause: drag teardown relies on delivery to the captured element
- confidence: likely

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 3 findings, files read: 4 -->
