## Playback follows an explainer clock instead of the mix clock
- where: site/src/explainers/kit/Explainer.tsx:173 (ExplainerBody)
- scenario: Play any explainer → the RAF timestamp goes to Playhead.sync, which computes its own elapsed time and repeat position and passes that position to Player.at instead of syncing the mix or transport to the RAF timestamp as CLAUDE.md requires.
- evidence: read
- severity: high
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: separate wall-clock accumulator
- confidence: sure

## Debugger seeks on the paused twin leave its stage stale
- where: site/src/explainers/kit/Explainer.tsx:193 (ExplainerBody)
- scenario: Pause Hide the Tab, then seek its listed “with rebase()” mix in the debugger → the paused RAF checks only the main playhead and the wake subscription also watches only the main mix. The twin is sampled only when the drawing effect runs, so the twin's lamp and trace stay where they were until another action redraws the stage.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts
- size: function
- cause: no paused invalidation for twin moves
- confidence: sure

## A paused canvas can retain the old pixel density
- where: site/src/explainers/kit/Explainer.tsx:208 (ExplainerBody)
- scenario: Pause an explainer and move a browser window with unchanged CSS dimensions from a 1× display to a 2× display → the canvas retains its 1× backing store and looks blurry until a redraw occurs. The draw effect reads devicePixelRatio only when another dependency changes, and useWidth observes CSS content dimensions.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/hooks.ts
- size: function
- cause: unobserved device pixel ratio
- confidence: sure

## Secondary mouse presses pause and seek the timeline
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Right-click an explainer timeline to open the browser context menu → pointerdown captures the pointer and calls seek, which jumps the playhead and pauses playback. Opening the context menu should preserve the run's position and playback state.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointer button is unchecked
- confidence: sure

## A drag can finish short of its release position
- where: site/src/explainers/kit/Timeline.tsx:102 (Timeline)
- scenario: Flick the timeline toward its end and release when the pointerup coordinates are farther along than the last delivered pointermove → the playhead stays at the last move. The release handler clears the drag without seeking to the release coordinate.
- evidence: read
- severity: low
- fix:
- size: line
- cause: release position is discarded
- confidence: sure

## Tick generation exceeds its documented tick budget
- where: site/src/explainers/kit/draw.ts:40 (ticksFor)
- scenario: The Channel explainer draws the −1 to 3 axis with a tick budget of four at a 320 px stage width → ticksFor emits −1, 0, 1, 2 and 3. The helper promises at most four ticks, and the caller computes that budget from the available width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: step selection counts intervals as ticks
- confidence: sure

## Files read
site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts
<!-- done: 6 findings, files read: 6 -->
