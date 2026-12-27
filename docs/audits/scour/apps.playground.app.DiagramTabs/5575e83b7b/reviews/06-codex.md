## Box captions and parameters can stay stale after a composition edit
- where: apps/playground/src/app/flowKey.ts:32 (flowKey)
- scenario: With Timing open while playback is paused, change the fixed start of a group that owns a voice, keeping the group in the same waiting phase. The group's box detail changes, but its cache key stays the same, so the old time remains visible. Both also keeps old boxed-group parameter rows when those rows are the only change.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/flowKey.ts
- size: line
- cause: the cache key omits rendered box detail and parameters
- confidence: sure

## Dragging a node in one preset pins a different preset's node
- where: apps/playground/src/app/BothPanel.tsx:30 (BothPanel)
- scenario: In Both, enable edit and drag flash in the marks and hits preset. Load span fit. Its different flash voice uses the same node ID and inherits the prior preset's coordinates instead of being laid out with its own group.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/BothPanel.tsx, apps/playground/src/app/DiagramTabs.tsx, apps/playground/src/app/App.tsx
- size: design
- cause: module-wide positions keyed only by reusable node IDs
- confidence: sure

## Deleted nodes leave permanent entries in the drag map
- where: apps/playground/src/app/BothPanel.tsx:119 (BothPanel)
- scenario: Add a voice, drag its node in Both, delete the voice, and repeat. Each new voice has a fresh ID and the previous entry stays in the map. The map grows for the life of the page despite the composition's voice limit, and lay out stays visible even after deleting every pinned node.
- evidence: read
- severity: low
- fix: apps/playground/src/app/BothPanel.tsx
- size: function
- cause: saved positions are never pruned when nodes disappear
- confidence: sure

## Files read

apps/playground/src/app/BothPanel.tsx
apps/playground/src/app/DeskPanel.tsx
apps/playground/src/app/DiagramTabs.module.css
apps/playground/src/app/DiagramTabs.tsx
apps/playground/src/app/FlowPanel.module.css
apps/playground/src/app/FlowPanel.tsx
apps/playground/src/app/TimingPanel.tsx
apps/playground/src/app/flowKey.ts
apps/playground/src/app/useSize.ts

<!-- done: 3 findings, files read: 9 -->
