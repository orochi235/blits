## The patch trail stores artificial positions from the focus fade
- where: site/src/explainers/Patch.tsx:312 (Patch)
- scenario: Blur the window while either puck is away from zero, let the focus fade settle, then resume. The draw callback records the faded pose as a travel sample at the same time, overwriting the genuine sample. The puck can leave a ghost at a position its patch never read at that time. The trail should retain the sampled patch position while the focus transition changes its appearance.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: settled display poses used as trajectory samples
- confidence: sure

## The step easing plot omits the final jump with Jump set to end
- where: site/src/explainers/Patch.tsx:157 (plot)
- scenario: Select Steps, set the count to 1 and Jump to end. The easing curve is drawn as a flat line at zero across the entire box, though at phase 1 the easing returns 1. At the middle keyframe the live marker can appear at 1 with no curve or endpoint mark there. The graph should show the endpoint of the easing it teaches.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interval midpoint sampling omits endpoint values
- confidence: sure

## The spring trace runs outside its chart on narrow screens
- where: site/src/explainers/State.tsx:218 (State)
- scenario: Open the explainer in a 272 px wide viewport with the mobile page padding. A 240 px canvas is 216 px high, but the minimum rail and number-line heights put the trace at y=190 with a height of −6. The plot and its label overlap the other drawing instead of showing the spring's history in a readable chart.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed vertical minimums exceed the canvas height
- confidence: sure

## HideTab's two runs can disagree about whether the host has a frame
- where: site/src/explainers/Time.tsx:352 (HideTab)
- scenario: Open the page with the debug panel and pause one of the two HideTab mixes while the comparison is playing. The twin is an independent Player with its own transport, stepped toward the main player's time. One mix can stay behind while the other keeps moving. The two runs should share the host clock and its playback controls while demonstrating the different treatment of the hidden interval. CLAUDE.md requires one transport for the mixes in a demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: twin playback uses an independent transport
- confidence: sure

## Hiding at time zero marks the initial synced frame as hidden
- where: site/src/explainers/Time.tsx:370 (HideTab)
- scenario: Set Hide the tab at to 0 and scrub to the start. The scene deliberately syncs the initial frame to place the sweep and fade, so frame.hidden is false and the trace uses its visible-frame caption. Both sweep lanes still say “Hidden: no frames” because they check the raw time window. The lanes should reflect the actual frame status.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duplicate hidden-state test omits the initial-sync exception
- confidence: sure

## The focus fade can relabel a running sweep as waiting for its first frame
- where: site/src/explainers/Time.tsx:304 (sweeper)
- scenario: Let a sweep run for a second, then blur the window until the stage settles. The settled view drops the last() sweep channel when the display weight reaches zero, but the handle is still live. The empty pose therefore displays “Waiting for the first frame” on a run that has already advanced. The message should reflect playback state independently of the display fade.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing display channel interpreted as unstarted playback
- confidence: sure

## CatchUp has no positive-height trace on a narrow mobile canvas
- where: site/src/explainers/Time.tsx:196 (CatchUp)
- scenario: On a 240 px wide canvas the stage is 216 px high. The dials take 78 px and the number line takes 100 px, leaving a trace height of −6 after the remaining insets. The Seconds counted chart should retain room to show B's flat interval and catch-up.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed vertical minimums exceed the canvas height
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 7 findings, files read: 3 -->
