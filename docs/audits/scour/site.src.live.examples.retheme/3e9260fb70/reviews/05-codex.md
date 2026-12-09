## Stopping the retheme demo leaves its entire mock and controls in the root
- where: site/src/live/examples/retheme.ts:112 (demo setup)
- scenario: Mount retheme, call its returned stop function, then mount it again in the same root → the old mock and inert buttons stay visible next to the new demo. Stopping should remove the subtree this mount appended.
- evidence: read
- severity: medium
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Stopping the inks demo leaves its swatch grid in the root
- where: site/src/live/examples/inks.ts:37 (demo setup)
- scenario: Mount inks, call its returned stop function, then mount it again in the same root → the old swatches remain frozen next to the live swatches. Stopping should remove the grid this mount appended.
- evidence: read
- severity: medium
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Inks starts at a phase determined by how long the page has been open
- where: site/src/live/examples/inks.ts:61 (demo setup)
- scenario: Scroll the demo into view about two seconds after navigation, or click Run again at another point in the page lifetime → the moving swatch and the overlapping blue contribution can start near their midpoint keys instead of the authored red-only opening. Both looping voices are cued before the mix first syncs, so they start at clock zero and the first frame counts the time before the demo mounted.
- evidence: read
- severity: low
- size: line
- cause: looping voices cued before the first sync
- confidence: sure

## Dragging a touch between glow cards leaves the first card highlighted
- where: site/src/live/examples/glow.ts:48 (demo pointer handlers)
- scenario: Press the Channel card on a touchscreen, drag the same finger onto Patch, and hold it there → implicit pointer capture sends the drag to the original hit element and suppresses the boundary events that would move the glow. Channel stays raised until release. The documented pointer-over effect should follow the current hit area and should settle when the finger leaves the row.
- evidence: read
- severity: low
- size: function
- cause: tracking relies on boundary events suppressed by touch capture
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 4 findings, files read: 4 -->
