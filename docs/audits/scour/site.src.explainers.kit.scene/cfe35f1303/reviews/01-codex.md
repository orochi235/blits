## ticksFor can return more ticks than its stated maximum
- where: site/src/explainers/kit/draw.ts:33 (ticksFor)
- scenario: In the Catch-up explainer, a 256 px number line displaying 0 through 6 requests at most three ticks. The helper uses a step of 2 and draws four ticks (0, 2, 4, 6).
- evidence: read
- severity: low
- size: function
- cause: step selection counts intervals instead of tick positions
- confidence: sure

## Boomerang playback runs on a separate clock on the way back
- where: site/src/explainers/kit/playhead.ts:83 (Playhead.sync)
- scenario: Let the default Boomerang mode turn at the end, then set the mix rate to 0 or change its speed in the debug panel. The reverse leg still subtracts elapsed browser time at 1× and issues tape seeks each frame. The mix clock should control pause and speed on this leg too, as required by CLAUDE.md.
- evidence: read
- severity: medium
- size: design
- cause: independent reverse playback clock
- confidence: sure

## The hidden-tab comparison advances its twin independently of the main score
- where: site/src/explainers/kit/players.ts:39 (usePlayers)
- scenario: In the Hide Tab explainer with the debug panel open, change the rate of the “without rebase()” mix. The “with rebase()” half keeps advancing at its own rate and can show a different point in the simulated tab gap. The comparison calls for both takes at the same score time, with the difference coming from rebase behavior. The demos also require a shared transport under CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: independent clocks and playheads for side-by-side takes
- confidence: sure

## Looping restores an older playback rate at the wrap
- where: site/src/explainers/kit/playhead.ts:113 (Playhead.sync)
- scenario: Select Loop, let an explainer play through its first few frames at 1×, and change the mix to 2× in the panel midway through the lap. The wrap seeks into a frame recorded at 1×, which restores that rate. The following sync does not reapply 2×, so the new lap starts slower and can then speed up when it replays the old rate change. The selected playback rate should carry through the wrap.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: lap seek omits the rate write required after restoring history
- confidence: sure

## The ledger combines cached poses with weights from a different frame after a debugger seek
- where: site/src/explainers/kit/Ledger.tsx:71 (Ledger)
- scenario: In the Voice explainer, move the mix backward with the debugger while the page is unfocused and the requested playback is still on. The explainer holds its previous pose frame while the separate settle animation triggers renders. The ledger reads weightOf from the sought live handle, where the seek clears the probe weight, while its solo and folded cells still show the cached poses. The ledger should show weights and values from the same displayed frame.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts, site/src/explainers/kit/player.ts
- size: design
- cause: held frames contain live handles instead of sampled ledger weights
- confidence: likely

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

<!-- done: 5 findings, files read: 9 -->
