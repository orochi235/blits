## Role creates and rewrites a mix on every draw
- where: site/src/explainers/Role.tsx:108 (Role draw)
- scenario: Play the handover or scrub it repeatedly. Each redraw creates a new mix, syncs it at 0, changes two voice weights from the displayed progress, probes it and closes it. The comparison animation should run on the explainer's transport through voices that the debugger can pause and seek, as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: live comparison synthesized by the renderer
- confidence: sure

## Role settles only one of its two result lamps on blur
- where: site/src/explainers/Role.tsx:107 (Role draw)
- scenario: Blur the window halfway through the default handover. The active result lamp and its plot dot move toward the channel rest through the settled pose, while the comparison lamp and plot dot keep their original values. Switching Same role changes which lamp settles, even though both show the same held instant and should follow the same settle behavior.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: comparison value bypasses the held-frame fade
- confidence: sure

## Voice's weight trace disagrees with the dots during blur settling
- where: site/src/explainers/Voice.tsx:125 (Voice draw)
- scenario: Blur during the default run at 2 seconds. The dots fade toward rest over 400 ms because their opacity reads the settled envelope, but the trace still shows full weight at the current-time marker. The plotted endpoint should agree with the displayed dot weights, as the Signal explainer's settled endpoint does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: trace ignores the held-frame fade
- confidence: sure

## Signal shows the old host level at a fractional backward scrub
- where: site/src/explainers/Signal.tsx:73 (Signal draw)
- scenario: Play the Steps input past 2 seconds, then scrub directly back to 1.025 seconds. The engine seeks to the earlier input, but the player replaces that frame's history sample by calling signalScene's record callback without calling beforeSync. The callback's closed-over written value still holds 0.9 from after 2 seconds, so the gray trace and Level lamp show 0.9 where the recorded host input was 0.5.
- evidence: read
- severity: medium
- fix: site/src/explainers/signal/scene.ts, site/src/explainers/kit/player.ts
- size: function
- cause: seek-time recording reads a value outside the tape
- confidence: sure

## Mix can still be muting at the end of a run
- where: site/src/explainers/Mix.tsx:184 (scene)
- scenario: Select the finite 6500 ms mute setting and play forward. If the first browser frame to reach the event lands at 6510 ms, afterSync starts the 1500 ms fade at 6510 ms. Scrubbing to the 8000 ms end of that run still shows fading voices, even though the latest selectable mute time reserves exactly 1500 ms for them to leave.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: scheduled fade is stamped with actual frame arrival
- confidence: sure

## Role's caption promises a midpoint change for channels that stay steady
- where: site/src/explainers/Role.tsx:102 (Role)
- scenario: Select sum at the default gain of 0.06. Without the role, the two voices add 0.06 times their complementary weights and the result stays at 0.06. The plot says “the same either way,” while the caption still says the light flares or dips halfway through.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional caption for channel-dependent behavior
- confidence: sure

## Home's color readout darkens the tint against black while the swatch becomes transparent
- where: site/src/explainers/Home.tsx:92 (Home color format)
- scenario: Blur the page while Tint is on. During the settle, ink coverage drops below 1. The ledger formats that value with toHex's default black backdrop, so the hex color approaches black and then switches to a dash. The canvas instead renders the same tint at decreasing alpha over the stage. The color readout should describe the tint and its coverage, or use the same backdrop as the display.
- evidence: read
- severity: low
- fix:
- size: line
- cause: implicit black backdrop in the ledger formatter
- confidence: sure

## Voice's fade marker can precede the actual call
- where: site/src/explainers/Voice.tsx:141 (Voice draw)
- scenario: Play the default run with a busy browser that skips from 4450 ms to 4600 ms. The marker stays at 4500 ms, but the event runs after the 4600 ms sync and starts fading from m.now, so the weights are still at their pre-fade levels past the mark. The caption identifies the mark as where fade() is called.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: marker uses requested time while the call uses arrival time
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 8 findings, files read: 6 -->
