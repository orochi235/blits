## A source change can send a command based on the previous page's selection
- where: packages/panel/src/ui/Panel.tsx:189 (Panel)
- scenario: A docked host switches the source while the old page has an enabled step button. In the first commit, the button still reflects the old page's held clock and grid, but its handler sends to the new source. A host layout effect that activates the button during that commit can step the new page's held clock by the old page's interval. The old selection should stop driving commands as soon as the source changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: source changes before passive subscription reset
- confidence: sure

## A disabled grid menu can mistake a mix's own grid for its transport's grid
- where: packages/panel/src/ui/Clock.tsx:188 (GridSelect)
- scenario: Hold a shared transport with no transport grid, where the picked mix has its own 12 Hz grid and runs on a blits release whose hold exposes grid but lacks setGrid and canSetGrid. The agent reports the mix's positive grid and disables edits because that hold can only write the shared transport. The menu claims the transport already sets that 12 Hz grid for every mix. It should explain that this hold cannot edit the picked mix's grid.
- evidence: read
- severity: low
- fix:
- size: line
- cause: grid ownership inferred from a positive interval
- confidence: sure

## Moving the panel host can leave the floating panel outside the top layer
- where: packages/panel/src/ui/place.ts:147 (usePlace)
- scenario: A host reparents the mounted floating panel with appendChild in one task, without changing its size or scrolling or resizing the viewport. Removing the subtree closes its manual popover. If styles are resolved only after reinsertion, the same CSS animation can continue without another animationstart, and ResizeObserver has no size change to deliver. The panel can stay closed or sit under page content until a later resize or scroll. It should reenter the top layer after reattachment.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: top-layer recovery depends on style and geometry events
- confidence: likely

## A custom switch in the top bar loses its click to panel dragging
- where: packages/panel/src/ui/place.ts:221 (usePlace drag)
- scenario: A host passes a custom switch through PanelProps.bar. The switch has role="switch" and uses an ancestor outside the bar to manage keyboard focus, so neither it nor its ancestors inside the bar have tabindex. Pressing the switch in a floating panel starts a drag. The bar captures the pointer and receives the click that should toggle the host control.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag exclusion recognizes only some interactive roles
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 4 findings, files read: 4 -->
