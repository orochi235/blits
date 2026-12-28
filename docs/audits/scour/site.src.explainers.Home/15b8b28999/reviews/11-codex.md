## Patch's puck trails show authored samples in place of playback history
- where: site/src/explainers/Patch.tsx:201 (trailOf)
- scenario: Pause in mid-pass and seek one voice's handle to an unrelated phase in the debug panel. The ghost pucks immediately imply that the puck traveled through the 300 ms of authored phases preceding the destination, even though the handle jumped. The trails should come from engine playback or explicitly present authored reference samples. Computing animated trails again in draw also violates the demo rule in CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/scene.ts
- size: design
- cause: synthesized history from current elapsed and rate
- confidence: sure

## The step-start easing marker disagrees with its curve at the start
- where: site/src/explainers/Patch.tsx:360 (Patch)
- scenario: Select Steps, Jump start, and four steps, then scrub to phase zero. The easing curve begins at 0.25, while its playhead dot is drawn at zero. The dot in the easing plot should show the easing's value at the indicated input, even though the separate keys plot can pin an exact stop to its authored value.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: special-cased easing endpoints
- confidence: sure

## A paused Home logo can stay on its old hue during a forward scrub
- where: site/src/explainers/hues.ts:62 (shareLogoClock)
- scenario: Pause Home, let the header logo stop requesting frames, then scrub forward into a hue that Home has not played yet. Player.at reports moving(false) and advances the shared transport by sync calls through those new frames. The share drops that notification, and those syncs need not emit a seek or wake. The swatches update while the header logo stays painted at its previous clock position.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Player.ts, site/src/live/logo.ts
- size: function
- cause: redraw notification gated on playback intent
- confidence: sure

## Seeking Home's Tint voice can permanently desynchronize it from the logo
- where: site/src/explainers/Home.tsx:68 (scene.attach)
- scenario: In the debug panel, seek the Tint handle forward by one 4000 ms shade, then resume. The logo uses the elapsed callback only when building its own hue voice. Its independent hue voice continues from the original phase on the shared transport, so the two show different shades until the logo is rebuilt.
- evidence: read
- severity: low
- fix: site/src/live/logo.ts, site/src/explainers/hues.ts
- size: design
- cause: shared transport with a one-time voice offset
- confidence: sure

## Role's multiply handover changes when the demo settles
- where: site/src/explainers/Role.tsx:123 (Role)
- scenario: Keep Same role and Multiply selected with the default gain of 0.06, scrub to halfway and pause. The ledger subject's settled gain is rebuilt as a product of its two solo gains. As soon as settling begins, that promotes roughly 0.281 to the starting point of the fade in place of the folded 0.06. The selected lamp jumps and can show the same gain as the comparison during the settle.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts
- size: function
- cause: settling reconstructs a role as independent contributions
- confidence: sure

## Role's live markers leave the plot while Multiply settles
- where: site/src/explainers/Role.tsx:180 (Role)
- scenario: Pause the default Multiply handover and let it settle. The curve-derived upper bound is about 0.337, but the settled poses approach the Multiply rest of 1. Their unclipped markers leave the chart and then the canvas, even though the lamps still display valid values.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: axis range excludes displayed settled poses
- confidence: sure

## Voice schedules its recorded fade again on replay
- where: site/src/explainers/Voice.tsx:83 (scene.events)
- scenario: Play through the default 4500 ms fade, scrub back before it, and play forward through it again. The scene marks the event as unrecorded, so Player.due calls fade again even though the transport tape already replays it. The in-progress fade can ignore the repeated mutation, but the handle still records the extra host call, which can cut off later calls on the recorded branch.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: replay flag on a taped handle operation
- confidence: likely

## The panel browser check skips all four explainers
- where: site/src/explainers/Home.tsx:87 (Home)
- scenario: Run the panel check required by CLAUDE.md. Its manifest has no entries for Home, Patch, Role, or Voice, so it can pass without checking whether these explainers appear in the panel or respond to panel pause and seek.
- evidence: read
- severity: low
- fix: site/scripts/panel-demos.json
- size: design
- cause: explainers omitted from the panel check manifest
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Patch.tsx
site/src/explainers/Role.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 8 findings, files read: 5 -->
