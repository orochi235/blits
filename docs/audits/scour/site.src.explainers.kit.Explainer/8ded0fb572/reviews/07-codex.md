## Boomerang runs on a separate wall-time clock on the return leg
- where: site/src/explainers/kit/Explainer.tsx:198 (ExplainerBody)
- scenario: Let any explainer reach the turn in the default Boomerang mode. Playhead.sync measures RAF timestamp deltas itself and walks backward by seeking on each frame. Changing the mix rate in the panel does not control that traversal. CLAUDE.md requires the mix clock to own demo time and playback speed.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: reverse playback driven by RAF deltas
- confidence: sure

## The live scene and its twin use separate clocks
- where: site/src/explainers/kit/Explainer.tsx:199 (ExplainerBody)
- scenario: In Time's side-by-side explainer, change the main mix's playback speed in the debug panel. The main and twin each sync their own Playhead and Player, so sharing the RAF timestamp does not keep their elapsed times together. The examples cease to compare the same point in the run. CLAUDE.md requires multiple mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independently synced scene clocks
- confidence: sure

## A touch scrub can lose the drag when capture moves from a track to the slider
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: Start a horizontal touch drag on a track SVG. Touch gives that hit element implicit pointer capture. Crossing the slop threshold transfers capture to the outer slider, and the old target's bubbling lostpointercapture clears the slider's active pointer. The time jumps at the threshold and then stops following the finger.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: descendant capture loss mistaken for slider capture loss
- confidence: sure

## Resuming the twin from the debug panel leaves its playback loop stopped
- where: site/src/explainers/kit/Explainer.tsx:213 (ExplainerBody)
- scenario: Pause the Time explainer, then resume the twin's clock in the debug panel. The twin's wake has no subscription that starts playback. The paused loop calls moved() to read debugger seeks but never syncs the twin, so the panel can release its clock without the explainer supplying any frames.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts
- size: function
- cause: wake subscription covers only the main player
- confidence: sure

## Blur animates a synthetic fade that the scene's mixes never play
- where: site/src/explainers/kit/Explainer.tsx:181 (ExplainerBody)
- scenario: Blur the page while Home is playing. The main and solo mixes stop syncing immediately, while a separate settle mix drives scaling of their already-folded frame in the canvas and ledger. The debug panel still sees the live scene's held contributions. CLAUDE.md calls for voice fades on the demo mixes, or an immediate stop with settling disabled where a fade would cut the seek tape.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts, site/src/explainers/kit/player.ts
- size: design
- cause: post-probe pose scaling used as a playback fade
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts

<!-- done: 5 findings, files read: 6 -->
