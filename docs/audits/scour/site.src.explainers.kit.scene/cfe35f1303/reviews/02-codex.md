## The State explainer clips the numeric readout for large negative overshoots
- where: site/src/explainers/kit/draw.ts:127 (numberLine)
- scenario: In State, set the unprobed gap to about 2900 ms and leave maxDt uncapped. The first Euler step back throws the spring far to the right, and the ensuing swing drives it below -100. The readout then needs at least eight characters at 12 px monospace, but starts only 54 px from the canvas edge, cutting off the last digits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed right gutter independent of formatted width
- confidence: likely

## Boomerang playback runs on a separate clock on the way back
- where: site/src/explainers/kit/playhead.ts:83 (Playhead.sync)
- scenario: Let an explainer enter the default boomerang's return leg, then use the debug panel to change its mix rate. Forward playback uses the rate-adjusted mix time, but the return leg subtracts raw browser frame time and seeks to that result without syncing. A rate change therefore changes the outward speed and has no effect on the return speed. CLAUDE.md requires the mix or transport to own the demo's clock.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: independent reverse clock
- confidence: sure

## A late frame can play past the end in Once mode
- where: site/src/explainers/kit/playhead.ts:101 (Playhead.sync)
- scenario: Set Catch-up to Once and let a delayed animation frame arrive at 6200 ms after the preceding frame at 5950 ms. The timeline readout clamps to 6.00 s, but the returned frame was probed at about 6200 ms, so the stopwatch values exceed six seconds and the chart playhead is past the endpoint. The final displayed sample should be at the end of the run.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: ended frame uses unclamped live sample
- confidence: sure

## A delayed wrap can discard the start of the run before seeking back to it
- where: site/src/explainers/kit/playhead.ts:94 (Playhead.sync)
- scenario: Let the 6000 ms Catch-up explainer reach 5900 ms in Loop mode and stall animation frames for 7.4 s. The next sync takes the mix to 13300 ms before seeking to the wrapped time of 1300 ms. That time is outside the mix's 7000 ms history, so Player falls back to retained state well after the requested position.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: full overshoot advances history before wrap
- confidence: likely

## Hide the Tab's two runs fall out of step when the panel holds one mix
- where: site/src/explainers/kit/players.ts:44 (usePlayers)
- scenario: Open Hide the Tab with the debug panel and hold the “without rebase()” mix before the hidden stretch. The two playheads have independent clocks and the animation callback syncs each independently. The “with rebase()” run enters the shaded stretch while the held run is still before it, so the comparison shows different host times. The kit promises the twin follows the main run, and CLAUDE.md requires one transport for the mixes in a demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: independent clocks for the comparison runs
- confidence: sure

## The settled Channel ledger can show a product that differs from its displayed factors
- where: site/src/explainers/kit/settle.ts:148 (settled)
- scenario: On the Channel explainer, choose mul, set A to 0 and B to 2 at full weight, and start playback near the start of B's cycle. When the window loses focus, halfway through the fade the displayed factors are about 0.5 and 1.5, but the folded readout is 0.5 instead of about 0.75. Scaling an already-folded product toward 1 differs from folding two fading voices, so the explainer's multiplication sign and ledger disagree during the fade.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: pose-level scaling bypasses the per-voice fold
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
