## Changing the grid through an older agent can change every mix on the transport
- where: packages/panel/src/ui/Clock.tsx:187 (GridSelect)
- scenario: Connect the panel to the grid-capable agent from before db8849de8, select and hold one mix on a shared transport with a grid, and select another preset. That agent reports grid but omits canSetGrid, so the menu is enabled. Its grid handler writes the shared transport grid, changing sampling for the other mixes as well. The menu should enable a write only when the panel can establish that it is safe for the picked mix.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing capability treated as permission
- confidence: sure

## Opening a modal discards the floating window's manual resize
- where: packages/panel/src/ui/Panel.tsx:197 (Panel)
- scenario: Open the floating debugger, resize it with its native resize grip, open a page dialog with showModal(), then close the dialog. The keyed notice replaces the resized DOM node and the new window returns to its default dimensions. Its controls should return at the dimensions the user set, as they do when collapsing and reopening the pill.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts, packages/panel/src/ui/panel.css
- size: function
- cause: modal branch unmounts the element holding the inline dimensions
- confidence: sure

## A legacy seek acknowledgment can clear another viewer's pending scrub
- where: packages/panel/src/ui/Clock.tsx:40 (useScrub)
- scenario: Two panels subscribe to the same grid-capable older agent that sends seek but omits seekAck. Each sends its first scrub from the same reading before either gets an answer. When the first command reaches the agent, both panels see seek: 1 and clear their pending positions. The second panel snaps to the first panel's target before its own command arrives. A legacy sequence should settle a pending scrub only when it can identify that scrub.
- evidence: read
- severity: low
- fix:
- size: design
- cause: viewer-local sequences compared against a shared legacy watermark
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 3 findings, files read: 4 -->
