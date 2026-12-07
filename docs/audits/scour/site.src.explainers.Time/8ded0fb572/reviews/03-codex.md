## Patch graph markers combine the main voice's phase with a separate voice's value
- where: site/src/explainers/Patch.tsx:303 (Patch draw)
- scenario: Seek the main patch voice alone in the debug panel → the marker's horizontal coordinate uses that handle, but its vertical coordinate uses the unchanged solo mix, so the marker can leave the curve and disagree with the puck.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: marker coordinates come from different voice instances
- confidence: sure

## Patch draws motion trails before the voices have moved
- where: site/src/explainers/Patch.tsx:275 (Patch draw)
- scenario: Open the explainer or scrub to the first frame → the ghosts show samples from the tail of an imaginary previous pass, even though playback has no such history and the captioned trail represents where the puck was a moment ago.
- evidence: read
- severity: low
- fix:
- size: function
- cause: phase subtraction wraps without checking playback history
- confidence: sure

## The jump-start easing chart invents an initial value of zero
- where: site/src/explainers/Patch.tsx:318 (Patch draw)
- scenario: Select Steps, set Steps to 1 and Jump to start → the easing chart starts at zero and ramps up over the first sampled pixel, though the selected easing returns 1 even at input zero. The synthetic keys patch returns its first stop directly at zero, bypassing the easing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a keyframe endpoint substitutes for the easing's endpoint
- confidence: sure

## State's number-line rows overlap on a phone-sized stage
- where: site/src/explainers/State.tsx:196 (State draw)
- scenario: Open State on a 320 px phone viewport with the page's 16 px side padding → a stage about 288 px wide gives the number line about 55 px of height. Its fixed 46 px of vertical margins leave about 4.5 px per row for bars 8 and 12 px high and their value labels. The two subjects' bars and numeric readouts overlap.
- evidence: read
- severity: low
- fix:
- size: function
- cause: proportional region height ignores the number line's fixed row requirements
- confidence: sure

## The explainers advance a separate playback clock
- where: site/src/explainers/State.tsx:168 (State), site/src/explainers/Patch.tsx:252 (Patch), site/src/explainers/Time.tsx:152 (CatchUp), site/src/explainers/Time.tsx:334 (HideTab)
- scenario: Play or pause any of these explainers → Explainer accumulates its own time from animation frame deltas and uses that value to drive Player's fixed-step host clock. Play and pause update React state. CLAUDE.md requires the Blits clock to drive the demo and its controls.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: playback time and controls are owned outside the mix
- confidence: sure

## Patch's displayed solo plots read from unnamed mixes
- where: site/src/explainers/Patch.tsx:107 (scene)
- scenario: Open Patch with the debug panel and inspect the separate voice plots → the ledger causes Player to create one live-read mix per voice with no name, then remove them from the debug list. The plots still read those mixes every frame. CLAUDE.md requires demo mixes to be named so the panel can inspect them.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: ledger sampling allocates unlisted and unnamed solo mixes
- confidence: sure

## Catch-up's unprobed note overlaps the number line on phones
- where: site/src/explainers/Time.tsx:167 (CatchUp draw)
- scenario: Watch B during the shaded interval on a canvas 288 px wide → the dial's note baseline lands at about y=107 and the number line immediately below draws its first row across the same band. The note and row graphics compete for the same pixels.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dial annotations extend below their allocated region
- confidence: sure

## Hide the tab makes the default comparison use two transports
- where: site/src/explainers/Time.tsx:336 (HideTab)
- scenario: Open the panel and pause or seek either run → only that run's transport receives the command. The second run is rendered through a separate Player and is asked for the first player's frame time, so it can stop or move separately from the first. CLAUDE.md requires mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: the comparison uses independently controlled players
- confidence: sure

## The rebased sweep loses its rebase after rewinding across the hidden interval
- where: site/src/explainers/Time.tsx:262 (hideScene)
- scenario: Play past the default 4.5 s return, scrub back to 1 s, then replay through the return → Player has already marked the event as reached and skips its callback. Seeking back discards the later pace adjustment, and rebase itself only sets a flag for the next sync. The rebased run can count the hidden gap on replay, defeating the comparison.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: rebase is modeled as a one-shot event whose clock effect is cut by a backward seek
- confidence: sure

## A tab hidden at time zero misses the entire rebase comparison
- where: site/src/explainers/Time.tsx:261 (hideScene)
- scenario: Set Hide the tab at to 0 ms and leave Hidden for at 2500 ms → both runs skip their first sync until the return. The rebased run has no previous sync for rebase to preserve, so it cannot demonstrate resuming from the pre-hide sweep and fade. The hidden stage also describes the uninitialized sweep as already over.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the hide interval can begin before either mix takes its initial sample
- confidence: sure

## The hide duration control can overstate the actual gap by two seconds
- where: site/src/explainers/Time.tsx:234 (hiddenOf)
- scenario: Set Hide the tab at to 6000 ms and Hidden for to 4000 ms → the control says 4000 ms, but the shaded gap and skipped syncs end at 8000 ms, giving only 2000 ms hidden. Changing the duration past 2000 ms on this setting does nothing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interval end is clamped independently of the duration control
- confidence: sure

## The first sweep's title is clipped off the top of the phone canvas
- where: site/src/explainers/Time.tsx:289 (sweeper)
- scenario: Open Hide the tab on a 288 px canvas → the first lane is about 30 px tall, putting the title baseline at about y=-4 and clipping the entire “Without rebase()” title. The second lane still shows its title.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed title offset exceeds the proportional lane's available height
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 12 findings, files read: 3 -->
