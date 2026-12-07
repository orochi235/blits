## Explainer playback uses a separate clock and computes repeat motion in the frame loop
- where: site/src/explainers/kit/Explainer.tsx:216 (ExplainerBody)
- scenario: Play any explainer → the animation loop accumulates capped wall-time deltas, reflects or wraps its own cursor, and requests replay frames from Player. Blits should own playback time, rates and repeat motion, with the browser loop syncing and reading the mix.
- evidence: read
- severity: high
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: React-side playback clock
- confidence: sure

## The comparison scenes run on independent mix clocks
- where: site/src/explainers/kit/Explainer.tsx:115 (ExplainerBody)
- scenario: Run the hidden-tab comparison or manipulate its twin in the debugger → the twin advances by a separate Player call in the canvas effect, and a twin-only debugger move has no equivalent of the main player's wake or moved observer to update the paused display. The comparison should run on a shared transport, with debugger clock changes reflected by the stage.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: independent players and main-only debugger subscription
- confidence: sure

## A discarded render can leave a player registered with the debugger
- where: site/src/explainers/kit/Explainer.tsx:108 (ExplainerBody)
- scenario: Mount an explainer under React StrictMode → React discards one render-time Player allocation, but that allocation already registers a mix and may attach resources. Only the committed Player gets an effect cleanup. Register and attach players within a lifecycle that cleans up every allocation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: resource acquisition during render
- confidence: sure

## Shortening a paused score leaves the playhead beyond the new end
- where: site/src/explainers/kit/Explainer.tsx:210 (ExplainerBody)
- scenario: Scrub Score to the end with tempo 140, then increase tempo to 200 while paused → a new player is created and replayed to the old, longer time. The readout and slider can exceed the new duration, and the shorter song draws from past its end. Clamp the retained cursor when the duration shrinks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unchecked cursor reuse on player replacement
- confidence: sure

## A replacement scene draws the previous scene's frame
- where: site/src/explainers/kit/Explainer.tsx:257 (ExplainerBody)
- scenario: Change a scene control after the stage has drawn → the commit changes config and scene before the effect's replacement frame reaches React state. The drawing effect can pass old poses and subjects to the new config's draw call, and can pair the old main frame with a new twin. Draw a frame only with the scene and config that produced it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame state has no player identity
- confidence: sure

## A focused timeline can be scrubbed by the wrong pointer
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Drag the timeline with one finger and put a second finger on it → the second finger can seek independently, and lifting it clears the shared drag flag so the original finger stops seeking. Keep the drag tied to its initiating pointer and clear it when that pointer loses capture.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared drag flag with no pointer identity
- confidence: sure

## The slider can announce a value above its maximum
- where: site/src/explainers/kit/Timeline.tsx:70 (Timeline)
- scenario: Press End on a run lasting 1000.6 ms → the advertised maximum is 1000.6, while the advertised current value rounds to 1001. A slider's current value should stay within its announced range.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inconsistent ARIA precision
- confidence: sure

## The focus transition settles only the displayed fold
- where: site/src/explainers/kit/Explainer.tsx:192 (ExplainerBody)
- scenario: Blur the Channel explainer while it plays → the stage applies a multiplier to a copy of the folded pose, so the folded lamp dims, but the solo lamps, the ledger, and the debugger still show their unfaded values. The focus transition should fade the actual voices where settling applies and preserve replay history where the loop requires settling to be disabled.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/settle.ts
- size: design
- cause: detached draw-time settling
- confidence: sure

## Timeline scrubbing can play the Score's audio
- where: site/src/explainers/kit/Explainer.tsx:324 (ExplainerBody)
- scenario: With Score sound enabled, drag forward slowly across note onsets → adjacent seeks can advance by one to four frames. Player classifies those advances as playback and enables audio booking even though the timeline action sets playing to false. The seek must carry its scrub intent to the audio attachment.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: playback intent inferred from jump distance
- confidence: sure

## Once mode can stop before the mix reaches its announced end
- where: site/src/explainers/kit/Explainer.tsx:220 (ExplainerBody)
- scenario: Play a score whose duration falls between two frame samples in Once mode → show(duration) advances Player only to the preceding sample, then the callback stops scheduling. The UI shows the end while the mix stays before the time scheduled for its end mark.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: endpoint rounded down before stopping
- confidence: sure

## Course sampling creates unnamed mixes
- where: site/src/explainers/kit/Explainer.tsx:122 (ExplainerBody)
- scenario: Open any explainer with tracks → coursesOver constructs a Player without a name; its main mix and any solo mixes are closed to debugger listing. The repository requires explainer mixes to have names so their work is visible in the panel.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: unnamed sampling and solo construction
- confidence: sure

## A paused canvas keeps its old colors after a color-scheme change
- where: site/src/explainers/kit/Explainer.tsx:272 (ExplainerBody)
- scenario: Pause a visible explainer, then change the system appearance without resizing the page → CSS tokens change immediately, while readInk only runs on a draw and the draw effect has no color-scheme dependency. The rasterized text and marks retain their old colors until another action happens to redraw the canvas.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no theme-change invalidation
- confidence: sure

## Enabling reduced motion while an explainer is open leaves it autoplaying
- where: site/src/explainers/kit/hooks.ts:4 (useReducedMotion)
- scenario: Enable the operating system's reduced-motion preference while an explainer is playing automatically → the hook keeps its initial media-query result and the explainer also initializes playing only once. Autoplay continues until the visitor stops it or reloads.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: reduced motion sampled only on mount
- confidence: sure

## Holding Space after toggling a demo can scroll the page
- where: site/src/explainers/kit/space.ts:22 (onKey)
- scenario: Hold Space with a demo visible and focus on the page body → the first event toggles the demo and cancels scrolling, but repeated keydowns return before preventDefault and can scroll the page. Suppress the default for repetitions of the captured shortcut without toggling again.
- evidence: read
- severity: low
- fix:
- size: line
- cause: repeat bypasses default cancellation
- confidence: sure

## The demo shortcut consumes spaces in plaintext-only editors
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Type Space in a contenteditable="plaintext-only" element while an explainer is visible → the target misses OWNS_SPACE, so the global handler cancels the keystroke and toggles the demo instead of inserting a space.
- evidence: read
- severity: low
- fix:
- size: line
- cause: editable selector omits plaintext-only
- confidence: sure

## A large number-line domain can freeze the canvas and page
- where: site/src/explainers/kit/draw.ts:40 (numberLine)
- scenario: Draw a number line over a range of one billion numeric units → the helper creates and labels one tick per integer on the UI thread, even though the canvas has room for a handful. On a domain beginning at 2 ** 53 the increment can also stop changing the loop counter. Bound the tick count and choose spacing from the span.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded unit-step tick generation
- confidence: sure

## Dashed traces lose their dash cadence on sloped series
- where: site/src/explainers/kit/draw.ts:173 (trace)
- scenario: Draw a dashed trace with regularly timed samples and steeply alternating values → each segment starts a new dash pattern whose offset accounts only for horizontal travel. Since the stroke uses distance along each sloping segment, the phase jumps at joins instead of maintaining a continuous cadence.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dash phase uses projected time instead of path length
- confidence: sure

## Pausing the score leaves already-booked audio playing
- where: site/src/explainers/kit/Explainer.tsx:283 (ExplainerBody)
- scenario: Pause Score with sound enabled during a sustained note or just before a note already booked within the 150 ms lookahead → the frame loop stops, but the attachment never receives moving(false), so sounding notes continue and booked notes can start after the stage has paused.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: pause stops frames without notifying the playback attachment
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts

<!-- done: 18 findings, files read: 6 -->
