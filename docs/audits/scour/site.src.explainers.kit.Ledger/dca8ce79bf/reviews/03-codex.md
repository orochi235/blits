## Right and middle clicks seek and pause the explainer
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Right-click the slider to open the browser context menu, or middle-click it → pointer capture and seek run immediately, and Explainer pauses; only the normal scrub gesture should change playback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointer-down accepts non-primary mouse buttons
- confidence: sure

## Debugger seeks can put the timeline slider outside its own range
- where: site/src/explainers/kit/Timeline.tsx:55 (Timeline)
- scenario: Pause and use the debugger to seek to a frame beyond the run's duration, such as the final synced frame for a between-frame duration → the playhead can lie beyond the right edge and aria-valuenow can exceed aria-valuemax; the slider should stay within its displayed interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external time is used without a display clamp
- confidence: sure

## Toggling a ledger voice removes focus from its checkbox
- where: site/src/explainers/kit/ledger-rows.ts:25 (rows)
- scenario: Tab to Wave on the home explainer and press Space to switch it off → the row changes key from `voice 1` to `off Wave`, so React replaces the focused checkbox; pressing Space again cannot switch it back without finding the checkbox again. The first row for a switch should keep its identity whether or not its voice is present.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle row identity depends on the current voice index and switch state
- confidence: sure

## The timeline leaves a gap at the end of between-frame runs
- where: site/src/explainers/kit/courses.ts:29 (coursesOver)
- scenario: Set the Score tempo so that the duration falls between two frames → the weight path ends at the previous grid frame and never reaches the right edge. Scrubbing to End uses the next grid frame in Playhead.seek, so the track also omits the state actually shown there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sample schedule floors the endpoint that playback rounds up to a frame
- confidence: sure

## Voices with the same label are merged without a shared track
- where: site/src/explainers/kit/courses.ts:102 (tracksOf)
- scenario: Give two independently cued voices the same name and omit the optional track on both → the ledger lists both, but the timeline merges them, keeps the first color, and removes both channel lines. VoiceSpec.track says a voice without a track is on its own row. An explicit track matching an unrelated voice's label also merges the two.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: display labels double as group identity and React key
- confidence: sure

## The explainer advances playback on a separate clock from the mix
- where: site/src/explainers/kit/scene.ts:3 (FRAME)
- scenario: Play an explainer with the panel open and use the panel to change the mix's rate → Playhead.sync still computes its own elapsed time and repeat position from animation frame timestamps, and Player.at decides how many synthetic FRAME ticks to pass to the mix and its separately clocked solos. The page and panel can therefore advance the run by different amounts. CLAUDE.md requires the mix or shared transport to own playback time and receive the frame's timestamp.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.ts, site/src/explainers/kit/players.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: a host-maintained playhead drives independently clocked mixes
- confidence: sure

## Timeline gradients can miss the final color of a run
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Pass 122 color samples across a run whose color changes on its last sample → stops uses a stride of two and ends on index 120, so the gradient extends that preceding color to the end instead of showing index 121. This can hide a color-only cue near the end.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: gradient decimation does not retain the final sample
- confidence: sure

## A gap in a sampled channel can keep a more distant value
- where: site/src/explainers/kit/courses.ts:124 (held)
- scenario: A voice writes a numeric value of 0 at one frame, omits the channel for four frames, then writes 1 → the timeline keeps 0 through all four frames, including the one immediately before 1. The helper promises the nearest written value on either side, which would select 1 toward the end of the gap.
- evidence: read
- severity: low
- fix:
- size: function
- cause: forward fill ignores the next written sample
- confidence: sure

## Long runs can throw while choosing or drawing a numeric channel
- where: site/src/explainers/kit/courses.ts:65 (coursesOver)
- scenario: Build an explainer with a 40-minute run and a sampled numeric channel → the roughly 144,001 samples become individual Math.max and Math.min arguments, exceeding the argument limit in browsers such as Chrome. The timeline should reduce the samples without a variadic call. Timeline also sends the array to spread, which repeats the variadic extrema calls.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: unbounded sample arrays are spread into function arguments
- confidence: likely

## Turning every Home voice off still replays the entire run to draw a placeholder
- where: site/src/explainers/kit/courses.ts:95 (tracksOf)
- scenario: Uncheck the final active Home voice → tracksOf constructs a sampling player and loops across the entire run with no handles before returning a static scrub track. This blocks the render doing work that cannot affect the result.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the no-voice shortcut runs after sampling
- confidence: sure

## The ledger can show voice weights that disagree with its settled poses
- where: site/src/explainers/kit/Ledger.tsx:66 (Ledger)
- scenario: Let Pulse play on Home until its fade-in finishes, then switch to another window and let the explainer settle → the solo and folded values fade toward rest, but the weight column still reads the frozen main mix handle and stays at 1. The weight should describe the contribution displayed alongside it.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: settling transforms poses while retaining live unscaled handles
- confidence: sure

## Track sampling briefly publishes its supposedly private mixes
- where: site/src/explainers/kit/courses.ts:31 (coursesOver)
- scenario: Change a control with the debug panel subscribed to mix changes → building the new timeline constructs a supposedly unlisted Player, but mix creation synchronously publishes each sampling mix before Player closes it. Debug subscribers receive add and gone notifications for the main sampling mix and every solo, despite the documented guarantee that sampling mixes stay off the list from the start.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, src/engine/mix/mixer.ts
- size: design
- cause: unlisted sampling constructs ordinary registered mixes and then unregisters them
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/scene.ts

<!-- done: 12 findings, files read: 6 -->
