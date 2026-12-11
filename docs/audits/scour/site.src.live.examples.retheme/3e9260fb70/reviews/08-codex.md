## Pressing the selected Cycle option restarts its hue animation
- where: site/src/live/examples/retheme.ts:156 (pick)
- scenario: Leave the default Cycle selected until it reaches the opposite side of the hue circle, then press the already-pressed Cycle button. The control still reports the same selection, but the handoff introduces a new Cycle voice at phase zero and pulls the visible hue toward the start of the circle. Selecting the current brand mode should leave its running phase alone.
- evidence: read
- severity: low
- fix: site/src/live/examples/retheme.test.ts
- size: line
- cause: unconditional handoff for the current selection
- confidence: sure

## A captured pen keeps the wrong card glowing during a drag
- where: site/src/live/examples/glow.ts:54 (pointermove handler)
- scenario: On a pen touchscreen that implicitly captures the pen on contact, press the Channel card with the pen and drag onto Patch without lifting it. Capture keeps the events targeted at Channel, and the coordinate hit test runs only for touch pointers. Channel stays lit while the pen is over Patch, which should take over the glow.
- evidence: read
- severity: low
- fix: site/src/live/examples/glow.test.ts
- size: line
- cause: capture-aware hit testing limited to touch
- confidence: likely

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
