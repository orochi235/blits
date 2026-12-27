## Floating panels drift under a scaled mount ancestor
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Mount a floating panel inside a container with transform: scale(0.5). A CSS left of 16px contributes 8px to the measured viewport position, but the hook subtracts 16px to infer the origin. The resulting style neither lands at the requested viewport position nor tracks a drag one-for-one.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: local CSS offsets and viewport distances treated as interchangeable
- confidence: sure

## Changing a mount ancestor's position can strand the floating panel offscreen
- where: packages/panel/src/ui/place.ts:111 (usePlace)
- scenario: Mount inside a translated container, then open a layout sidebar that shifts that container without resizing the panel or scrolling or resizing the viewport. Its fixed containing block moves, but the hook keeps subtracting its previous origin. The panel moves with the container and can become unreachable even though its saved viewport position is still in bounds.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: no measurement on position-only changes
- confidence: sure

## Dragging from the mix name also selects text
- where: packages/panel/src/ui/place.ts:174 (drag)
- scenario: In the floating pill, press on the visible mix name with a mouse and drag horizontally across it. The panel starts moving, but pointer capture does not cancel the default text-selection gesture, and the pill has no user-select rule. The drag leaves a text selection alongside the panel move.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: the drag surface permits native text selection
- confidence: likely

## The history note omits stepping for a running mix until the clock is held
- where: packages/panel/src/ui/Panel.tsx:250 (Notes)
- scenario: Pick a running mix without history, such as a mix made before the debugger was mounted. While free, the reading omits canStep, and the note lists only playback as available while held. Pressing hold immediately enables Step for the same mix. The free reading has no capability information and should not be treated as a negative answer about stepping while held.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absent capability treated as false in the free state
- confidence: sure

## A mouse leaving one subject can clear the pen's outline on another
- where: packages/panel/src/ui/Side.tsx:97 (Side)
- scenario: On a pen-capable machine with a mouse, hover subject A with the mouse, then subject B with the pen, then move the mouse out of A while keeping the pen over B. A's pointer leave clears the viewer's only hover entry, removing B's outline while the pen still hovers its row.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover ownership tracks the panel without the pointer
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts
<!-- done: 5 findings, files read: 6 -->
