## Group box edits can leave stale text in Timing and Both
- where: apps/playground/src/app/flowKey.ts:32 (flowKey)
- scenario: Give a group an owned voice, pause playback, and change a fixed timing value that is printed in the group's box. The box keeps the same ID, label, members, hue and lifecycle tone. Timing and Both reuse the previous diagram when the other keyed fields stay equal, so the box keeps showing the old value. Both also loses updates that change only the box's parameter rows.
- evidence: read
- severity: medium
- size: line
- cause: box detail and parameters omitted from the display cache key
- confidence: sure

## A playback stamp update keeps Flow's layout pinned during later header clicks
- where: apps/playground/src/app/FlowPanel.tsx:47 (FlowPanel)
- scenario: In Flow, collapse a channel card while paused before its stamp has changed, then play until its stamp weight changes and pause again. Reopen the card. The stamp update left hold enabled even though the header click changes card height. FlowDiagram rebuilds for the collapse state with every existing node pinned to the old coordinates, so the expanded card can encroach on its neighbors instead of making room for its rows. Reopening the same card before the stamp update allows it to relayout.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: stamp-only position hold applied to card geometry changes
- confidence: likely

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
<!-- done: 2 findings, files read: 9 -->
