## Puck trails show screen refresh history instead of the recent motion
- where: site/src/explainers/Patch.tsx:204 (sampleTrail)
- scenario: Play the same segment on a 60 Hz and a 30 Hz display, or scrub directly to its end. The ten ghosts cover about 167 ms at 60 Hz and up to 300 ms at 30 Hz. A direct scrub clears the tail and reverse boomerang playback never accumulates one. The trail should come from the patch's recent motion on the mix or voice timeline.
- evidence: read
- severity: medium
- size: function
- cause: draw-time sample queue drives the trail
- confidence: sure

## Patch plots lose their drawing area on ordinary narrow screens
- where: site/src/explainers/Patch.tsx:338 (Patch draw)
- scenario: At a 240 px stage width the 0.68 aspect gives 163 px of height. The two main plots get roughly 14 px each, with titles drawn at y + 18, and the easing plot is only 41 px wide. The captions and plots should remain readable on a narrow viewport.
- evidence: read
- severity: medium
- size: function
- cause: fixed rail height and side-by-side plots without a narrow layout
- confidence: sure

## The Time comparison runs on separate mix clocks
- where: site/src/explainers/Time.tsx:351 (HideTab)
- scenario: Open the panel and pause or seek the With rebase mix. The other run continues from the main playhead and the twin can stand at a different point, even though the comparison says the two runs share a clock. CLAUDE.md requires one transport for the comparison. The twin gets a separate Player, and neither scene has a ledger that would even create a transport inside its own Player.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: duplicate independent players driven by the main explainer time
- confidence: sure

## The three explainers advance a wall-clock playhead ahead of their mixes
- where: site/src/explainers/Patch.tsx:287 (Patch)
- where: site/src/explainers/State.tsx:176 (State)
- where: site/src/explainers/Time.tsx:152 (CatchUp)
- where: site/src/explainers/Time.tsx:350 (HideTab)
- scenario: Play through a dropped display frame. The shared kit computes a separate elapsed time from animation frame timestamps, then seeks or synthesizes intermediate fixed 60 Hz syncs and probes to reach it. For example, Catch-up's continuously probed subjects are advanced through the missed frames even though the host never received them. CLAUDE.md makes the mix or transport the demo's clock and requires the real frame timestamp for each sync. Hide the tab's intentionally simulated outage still needs an explicit clock policy as part of the comparison.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: host playhead owns playback time and fabricates sync timestamps
- confidence: sure

## The steps curve omits the endpoint values the live marker reads
- where: site/src/explainers/Patch.tsx:157 (plot)
- scenario: Pick four steps and Jump end. The easing plot's last plateau reaches the right edge at 0.75, but at the first key segment's end the easing marker is at 1. The plot only evaluates plateau midpoints and never draws the terminal jump. With Jump start, the keys plot likewise begins at 0.25 although the live value at phase zero is exactly 0.
- evidence: read
- severity: low
- size: function
- cause: midpoint-only graph sampling at discontinuous endpoints
- confidence: sure

## The State chart runs out of height on narrow viewports
- where: site/src/explainers/State.tsx:218 (State draw)
- scenario: At a 240 px stage width, the 216 px canvas gives 96 px to the rails and 82 px to the number line. The remaining chart height is −6 px, so the trace is inverted and its title is drawn outside the chart. The chart should retain enough space to show the frozen stretch and catch-up.
- evidence: read
- severity: medium
- size: function
- cause: chart receives the remainder after fixed minimum panel heights
- confidence: sure

## The Catch-up chart runs out of height on narrow viewports
- where: site/src/explainers/Time.tsx:196 (CatchUp draw)
- scenario: At a 240 px stage width, the 216 px canvas gives 78 px to the dials and 100 px to the number line. The chart gets −6 px of height and plots upside down. Its trace should still show when B freezes and catches up.
- evidence: read
- severity: medium
- size: function
- cause: chart receives the remainder after fixed minimum panel heights
- confidence: sure

## Hide at zero labels the initial synced frame as a frame the host never received
- where: site/src/explainers/Time.tsx:370 (HideTab draw)
- scenario: Set Hide the tab at to 0 ms and scrub to the start. The scene deliberately syncs and probes at 0 to establish both voices, and frame.hidden is false. The stage still says Hidden: no frames because it checks the slider interval directly. The stage status should agree with the scene's actual frame state.
- evidence: read
- severity: low
- size: line
- cause: stage duplicates the hidden test without the initial-frame exception
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 8 findings, files read: 3 -->
