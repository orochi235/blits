## Boomerang playback bypasses the mix clock on the return leg
- where: site/src/explainers/kit/playhead.ts:84 (Playhead.sync)
- scenario: Let a site explainer turn around in Boomerang mode, then set its mix rate to 0 in the debug panel. The return leg still subtracts browser timestamp deltas and seeks to progressively earlier score times. The mix's rate should control playback in both directions, per CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: separate browser timestamp clock for reverse playback
- confidence: sure

## A twin explainer can drift away from the main explainer's time
- where: site/src/explainers/kit/players.ts:39 (usePlayers)
- scenario: Open the hidden-tab comparison in Time.tsx and pause or change the main mix rate in the debug panel. The comparison still syncs its independent player at the original rate, so the two traces can show different score times under one time display. The twin is documented to follow the main player's time, and CLAUDE.md requires a shared transport for mixes in one demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: separate transports for the two comparison players
- confidence: sure

## The tick generator exceeds its advertised maximum
- where: site/src/explainers/kit/draw.ts:40 (ticksFor)
- scenario: A number line spanning 0 to 10 with room for five ticks asks for ticksFor(0, 10, 5). The helper emits six labels, 0 through 10 in steps of 2, because it budgets intervals while its contract and caller budget labels.
- evidence: read
- severity: low
- fix:
- size: function
- cause: counting gaps instead of ticks
- confidence: sure

## Number-line ticks disagree with the placement of the same values
- where: site/src/explainers/kit/draw.ts:85 (numberLine)
- scenario: Use the existing draw.test.ts configuration with a 0–10 scale, rest and row value 2, and place(v) = v * 2. The rest marker and dot are drawn at the coordinate for 4 while the tick for 2 stays at the untransformed coordinate. The axis labels should identify the coordinates at which the scale places values.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ticks bypass the scale transform
- confidence: sure

## Looping restores the old playback rate
- where: site/src/explainers/kit/playhead.ts:113 (Playhead.sync)
- scenario: While an explainer plays in Loop mode, set its debug-panel mix speed to 2× after the beginning. On the next wrap, seeking to the beginning restores the rate recorded there, typically 1×, and the subsequent sync uses it. Whole-score loops should restore the current rate after seeking, as CLAUDE.md specifies.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: loop seek omits the rate write
- confidence: sure

## The folded ledger value disagrees with its displayed inputs while settling
- where: site/src/explainers/kit/settle.ts:156 (settled)
- scenario: In Channel, select Multiply, use full weights and values 0.8 and 1.5, and switch away while B is at its peak. At half fade the solo values say 0.900 and 1.250, whose product is 1.125, but the Folded row says 1.100 because it independently interpolates the original 1.200 toward 1. The discrepancy also appears on the stage, where the multiplication sign and equals sign connect those same values.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: scaling a folded pose after a nonlinear fold
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 6 findings, files read: 9 -->
