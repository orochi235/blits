## Editing a boxed group can leave its rows stale in Timing and Both
- where: apps/playground/src/app/flowKey.ts:32 (flowKey)
- scenario: At playhead zero, change an unanchored owner group's start from 500 ms to 800 ms while it and its child are still waiting. Timing keeps the old start text because that box detail is absent from the key and the nodes, edges, and tones are unchanged. In Both, changing the same group's weight from 1 to 0.5 also leaves its displayed rows unchanged because box parameters are absent from the key.
- evidence: read
- severity: medium
- size: line
- cause: box rows omitted from the cache key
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

<!-- done: 1 findings, files read: 9 -->

