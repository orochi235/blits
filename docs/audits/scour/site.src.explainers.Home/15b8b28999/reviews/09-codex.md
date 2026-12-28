## Patch's trail invents motion for a frozen or scrubbed voice
- where: site/src/explainers/Patch.tsx:201 (trailOf)
- scenario: In the debug panel, pause one Patch voice at a point on its slope while leaving the mix running. The puck stays put, but the ghosts keep showing different positions indefinitely. A handle seek likewise fills the trail from the destination's neighboring phases even if the voice never played them. The caption in code describes the ghosts as where the puck was a moment ago. The trail should come from the mix's recorded readings and follow its playback, including the boomerang where the mix reverses while the handle still reports positive rate.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/scene.ts, site/src/explainers/kit/player.ts
- size: design
- cause: paint reconstructs history from elapsed time and voice rate
- confidence: sure

## The steps easing marker sits off its curve at phase zero
- where: site/src/explainers/Patch.tsx:360 (Patch)
- scenario: Select steps with four steps and Jump Start, then scrub to the beginning. The easing curve starts at 0.25, but its marker is drawn at 0. The keys patch honoring its authored stop at zero does not change the value of the separate easing curve, which is what the right plot is labeled as showing.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint overrides from keyframe sampling applied to a standalone easing
- confidence: sure

## Role starts its handover one sample before the advertised hold expires
- where: site/src/explainers/Role.tsx:39 (leaving, arriving)
- scenario: With the normal explainer player, scrub to 1000 ms. The first sync is at 1000/60 ms on the shared transport. The player's visible time starts at zero by subtracting that lead, but the two role weights take the absolute mix timestamp, so B already has weight about 0.00417. At 998 ms the supposed all-A hold has already ended. Both weight callbacks should measure from the start of the run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absolute mix timestamp used as time since cue
- confidence: sure

## Voice's trace cursor lags the weight sample it labels
- where: site/src/explainers/Voice.tsx:156 (Voice)
- scenario: Scrub to a point between two samples, such as 109 ms on the initial fade-in. Player.seekFrame probes and records the weights at 109 ms and the timeline advances to that time, while Frame.t remains on the 100 ms sample boundary. The vertical cursor is drawn back at 100 ms and can cross a different weight from the current dots. It should mark the actual time of the displayed reading.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cursor uses the frame grid while the trace uses precise sample times
- confidence: sure

## Voice reissues a fade that the tape already replayed
- where: site/src/explainers/Voice.tsx:83 (scene)
- scenario: Play past the default fade, make a later recorded handle edit in the debug panel, then seek to before the fade and play forward on the recorded branch. The transport replays the recorded fade during sync. The after-sync event then calls fade again because it is flagged `replays`. The handle records this second call even when the voice is already fading, so it can cut off the later edit. Replaying the recorded run should preserve that edit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: a taped handle operation is marked as an event the tape does not keep
- confidence: likely

## Role's live plot markers leave the chart as the explainer settles
- where: site/src/explainers/Role.tsx:180 (Role)
- scenario: Keep the default Multiply and 0.06 gain, leave the explainer playing, and switch to another window. The library settles the live gains toward Multiply's rest of 1. The chart still tops out near 0.337, derived from the fully weighted comparison curves, and the live markers are drawn without clipping. They rise out of the plot through the stage instead of remaining in the chart, which only labels rest with an up arrow.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static plot domain excludes values used by the live markers
- confidence: sure

## Files read

site/src/explainers/Home.tsx  
site/src/explainers/Patch.tsx  
site/src/explainers/Role.tsx  
site/src/explainers/Voice.tsx  
site/src/explainers/hues.ts

<!-- done: 6 findings, files read: 5 -->
