## Both retains layouts for openings that undo can no longer reach
- where: apps/playground/src/app/DiagramTabs.tsx:45 (DiagramTabs)
- scenario: Drag a node in Both, open another preset, and repeat. Each opening gets a new number and a separate position map. The edit history retains only 200 steps, and recording an edit after undo also discards redo steps, but DiagramTabs holds every saved layout for the lifetime of the playground. Layouts for unreachable openings should be released while reachable undo and redo layouts stay available.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useComposition.ts, apps/playground/src/app/edits.ts
- size: design
- cause: layout retention independent of history reachability
- confidence: sure

## A new composition inherits the previous Desk’s scroll position
- where: apps/playground/src/app/DiagramTabs.tsx:75 (DiagramTabs)
- scenario: In a narrow playground, scroll a wide mixer desk right to its rule and value boxes. Keep Desk selected and open another composition whose desk also overflows. The same DeskPanel scroll element survives the change of opening, so the new desk starts at the old horizontal offset or its clamped equivalent, with its bus labels off screen. The new opening should start its view at the origin, consistent with the reset of the other diagrams.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Desk panel identity ignores the opening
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

<!-- done: 2 findings, files read: 9 -->
