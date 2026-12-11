## Explainer playback keeps its own clock and drives mixes by seeking
- where: site/src/explainers/kit/Explainer.tsx:175 (ExplainerBody)
- scenario: Let any explainer autoplay → RAF timestamps enter Playhead.sync, which stores its own elapsed time, computes the repeat position and calls Player.at through seek. Pausing stops that clock. The repository requires the mix or transport to own elapsed time and playback.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/players.ts
- size: design
- cause: repeat playback is driven by a separate RAF clock
- confidence: sure

## The twin mix is repositioned by drawing instead of sharing the main clock
- where: site/src/explainers/kit/Explainer.tsx:216 (ExplainerBody)
- scenario: Play a side-by-side explainer → the draw effect calls twin.at with the main frame's sampled time, independently positioning the twin whenever the effect redraws. The repository requires multiple playback mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: twin sampling is coupled to the canvas draw effect
- confidence: sure

## Right and middle clicks scrub and pause the timeline
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Right- or middle-click the timeline while an explainer is playing → pointerdown captures the mouse and seeks before any context menu or auxiliary action. The explainer pauses and jumps; scrubbing should require primary-button input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointerdown accepts auxiliary mouse buttons
- confidence: sure

## Shift+Space toggles a demo instead of scrolling back up the page
- where: site/src/explainers/kit/space.ts:23 (onKey)
- scenario: While reading a guide with a visible demo and focus on the page body, press Shift+Space → the global shortcut prevents the browser's page-up action and toggles the demo. The modified key should retain its browser scrolling behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the shortcut's modifier check omits Shift
- confidence: sure

## Number-line ticks exceed the requested maximum
- where: site/src/explainers/kit/draw.ts:34 (ticksFor)
- scenario: In the Channel explainer with a 296 px stage, the 160 px plot requests at most four ticks over −1 to 3. The helper keeps step 1 and draws five ticks, contrary to its documented limit. The step selection counts intervals instead of tick positions.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/draw.test.ts
- size: function
- cause: the tick limit is applied to intervals, with both endpoints included
- confidence: sure

## A paused canvas keeps its old backing resolution when device pixel ratio changes
- where: site/src/explainers/kit/Explainer.tsx:208 (ExplainerBody)
- scenario: Pause the explainer and move the browser to a higher-density display while its CSS stage dimensions stay fixed → the stage's ResizeObserver has no size change to report, and the draw effect keeps the old canvas backing resolution until playback or some other redraw. The paused stage should redraw at the new density.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/hooks.ts
- size: function
- cause: device pixel ratio is read during drawing but never observed
- confidence: sure

## Once playback can stop before the mix reaches the end
- where: site/src/explainers/kit/Explainer.tsx:175 (ExplainerBody)
- scenario: In Once mode, let the explainer approach the end and use the debug panel to hold its mix or turn the mix's rate down. When the next host-frame advance requests the end, Playhead.sync sets ended from that request and then seeks. Player.at can return an earlier frame because the mix is held or running slower. ExplainerBody displays that earlier frame but turns off playing, even though the actual mix never reached the end.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: function
- cause: end detection uses requested time instead of the resulting playhead time
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts
<!-- done: 7 findings, files read: 6 -->
