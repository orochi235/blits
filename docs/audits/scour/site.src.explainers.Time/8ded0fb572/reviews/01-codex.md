## A negative voice seek puts the patch's phase markers outside their plots
- where: site/src/explainers/Patch.tsx:266 (Patch draw)
- scenario: Seek the looping keys voice to −750 ms through its handle. The engine places it at phase 0.75 of the preceding pass, but the signed remainder puts its marker at −0.25 and the easing marker at −0.5. Both are clipped instead of marking the displayed sample.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: signed remainder used as a normalized phase
- confidence: sure

## Step easing is drawn as continuous motion across its jumps
- where: site/src/explainers/Patch.tsx:167 (plot)
- scenario: Select steps easing and inspect either plot of that easing. Connecting adjacent samples diagonally draws intermediate values the patch never returns. At narrow widths the artificial ramp spans a larger fraction of the easing plot.
- evidence: read
- severity: low
- fix:
- size: function
- cause: continuous line interpolation of discontinuous samples
- confidence: sure

## The puck trails show motion even when the voice has never moved
- where: site/src/explainers/Patch.tsx:275 (Patch draw)
- scenario: Open the explainer with reduced motion so it starts paused at phase zero. The ghosts present samples from the end of a previous pass as the puck's recent positions, though the voice has only rendered its first sample. A handle seek likewise fills the trail with invented positions immediately after the jump.
- evidence: read
- severity: low
- fix:
- size: function
- cause: synthetic phase offsets stand in for sampled voice history
- confidence: sure

## The maximum spring cap is treated as uncapped even though the probe gap can exceed it
- where: site/src/explainers/State.tsx:69 (scene)
- scenario: Select a 3,000 ms gap and a finite 3,000 ms cap. The last probe before the gap is at roughly 1,683 ms and the next is at 4,700 ms. The finite cap is omitted, so the Euler step receives roughly 3,017 ms instead of being clamped to 3,000 ms. The timeline also drops the finite cap from its label.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cap omitted based on the shaded interval length instead of the uncapped sentinel
- confidence: sure

## The two spring readouts overlap on a phone
- where: site/src/explainers/State.tsx:195 (State draw)
- scenario: At a 320 px viewport the stage is 288 px wide and about 245 px tall. The number line gets about 55 px of height. Its 46 px of fixed vertical padding leaves roughly 4.5 px between its two rows, so the labels, dots, and numeric readouts overlap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: percentage-based layout reserves less than the number line's minimum content height
- confidence: sure

## The longest catch-up setting can repeat without ever catching up
- where: site/src/explainers/Time.tsx:55 (catching)
- scenario: Set B's unprobed duration to 4,500 ms and play in the default Boomerang mode. B is first eligible to catch up at 6,000 ms, but the player reflects an overshooting frame before sampling the endpoint. In Loop mode it wraps before sampling it. Both can repeatedly show B freezing without showing the promised jump.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: first eligible probe is at an endpoint repeat playback can skip
- confidence: sure

## Hiding at the start makes both tab runs discard the hidden interval
- where: site/src/explainers/Time.tsx:261 (hideScene)
- scenario: Set Hide the tab at to 0 and leave Hidden for at 2,500 ms. Neither mix has synced before the interval, so the first sync establishes the start of both voices and rebase has no previous sync to preserve. The unre-based sweep and fade begin on return instead of having advanced by the hidden interval.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: initial hidden interval suppresses the sync that establishes voice origins
- confidence: sure

## Later hide settings silently shorten the configured interval
- where: site/src/explainers/Time.tsx:234 (hiddenOf)
- scenario: Choose Hide the tab at 6,000 ms and Hidden for 4,000 ms. The simulation shades and skips only 2,000 ms, and the first visible frame is at the end of the run. The controls show the full 4,000 ms while the comparison has no visible resumed portion during normal repeat playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent slider limits permit a window that extends past the fixed run
- confidence: sure

## Scrubbing back over the tab return can lose the rebase
- where: site/src/explainers/Time.tsx:262 (hideScene)
- scenario: Play through the default hidden interval, scrub to before it, then play forward again. The player has already marked the return event reached and skips the second call to rebase. The next sync counts the skipped host frames, so the rebased run can jump instead of resuming from where it stopped.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: the return event is gated by the furthest frame played even though rebase acts on the next sync
- confidence: likely

## The tab comparison runs two independent clocks despite promising one
- where: site/src/explainers/Time.tsx:336 (HideTab)
- scenario: Pause or seek one tab run in the debug panel. Each Player constructs a separate mix with its own transport, and the component drives the twin with the main Player's sampled frame index. The two clock controls can therefore move independently despite the shared-clock claim. The wrapper also advances a separate frame clock for these explainers and uses it to direct mix sync, contrary to CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: independently driven players instead of a shared blits transport
- confidence: sure

## The three counter readouts overlap on a phone
- where: site/src/explainers/Time.tsx:182 (CatchUp draw)
- scenario: At a 320 px viewport the number line has about 62 px for three rows. Its 46 px of fixed vertical padding leaves about 5 px between 12 px readouts and 10–12 px dots, so the values and dots overlap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: percentage-based layout reserves less than the number line's minimum content height
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 11 findings, files read: 3 -->
