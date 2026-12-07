## Explainer playback advances on a second clock
- where: site/src/explainers/kit/Explainer.tsx:214 (ExplainerBody)
- scenario: Play an explainer or leave a boomerang running → the RAF callback accumulates its own capped wall-time delta, reflects or wraps that time, and asks Player to reconstruct the resulting frame. Player syncs at synthetic fixed increments. The mix should own elapsed time and playback controls under CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: independent playhead and repeat arithmetic
- confidence: sure

## Side-by-side mixes do not share a transport
- where: site/src/explainers/kit/Explainer.tsx:113 (ExplainerBody)
- scenario: Open a twin explainer in the debug panel and seek its twin directly → the twin can show an independently chosen frame while the main time and frame stay put. CLAUDE.md requires one transport for a demo's mixes, and the twin prop promises a shared clock.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: independent players linked through draw-time sampling
- confidence: sure

## StrictMode can leave a ghost mix and remove the live one from the panel
- where: site/src/explainers/kit/Explainer.tsx:108 (ExplainerBody)
- scenario: Mount an explainer under React development StrictMode → memo initialization can construct a discarded Player whose registered mix and attached resources acquire no cleanup. Effect replay also closes the retained Player and reuses it, leaving the displayed mix unlisted. Each effect setup should own the Player it closes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: side-effecting player construction during render
- confidence: sure

## Config changes hand the new scene a frame from the previous player
- where: site/src/explainers/kit/Explainer.tsx:257 (ExplainerBody)
- scenario: Change a control that changes the scene's subjects → the first effect for that commit draws the retained old frame with the new config, scene kit, and potentially a new twin. The earlier show effect schedules a state update and cannot replace the current draw effect's captured frame. A draw callback indexing poses using the new config can get undefined.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame state carries no player identity
- confidence: sure

## Twin settling uses the main scene's channel definitions
- where: site/src/explainers/kit/Explainer.tsx:274 (ExplainerBody)
- scenario: Supply a twin with the same output type but different channel scaling and blur the window during playback → the twin is scaled using the main scene's definitions. The twin should settle using its own kit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: wrong kit supplied to twin settling
- confidence: sure

## Dragging the timeline with two pointers makes the active seek jump or stop
- where: site/src/explainers/kit/Timeline.tsx:83 (Timeline)
- scenario: Hold one finger on the timeline, then touch and lift a second finger there → the second finger seeks and releasing it disables the first finger's drag. Pointer moves from other fingers can also seek while held is true. The gesture should follow the initiating pointer through its release or capture loss.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared drag flag without pointer identity or capture-loss handling
- confidence: sure

## Shortening a paused run leaves its playhead outside the timeline
- where: site/src/explainers/kit/Explainer.tsx:210 (ExplainerBody)
- scenario: Seek near the end of the Score at a slow tempo and increase the tempo while paused → the new Player is sampled at the old time even if that exceeds the new song duration. The timeline receives an out-of-range slider value and draws the playhead past its right edge. Rebuilding the run should clamp the displayed and sampled time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retained playhead passed to replacement player without clamping
- confidence: sure

## Short forward scrubs can start the Score singing
- where: site/src/explainers/kit/Explainer.tsx:324 (ExplainerBody)
- scenario: With Score sound enabled, pause and drag the timeline slowly forward through notes a frame or two at a time → seek calls show, which calls Player.at. Player classifies forward moves of one to four frames as playing, so the choir can book audio while the explainer is paused. A scrub should suppress playback audio regardless of distance.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: playback intent inferred from frame distance
- confidence: sure

## Pausing the Score can leave booked audio playing
- where: site/src/explainers/kit/Explainer.tsx:283 (ExplainerBody)
- scenario: Pause the Score with sound enabled just after it books upcoming syllables → the explainer cancels the frame loop, but the choir receives no moving(false) call. Voices already booked on the audio clock can still start and sound after the stage freezes. The pause should hush sounding and scheduled voices.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: playback stops without notifying the scene attachment
- confidence: sure

## A paused canvas retains old colors after the system theme changes
- where: site/src/explainers/kit/Explainer.tsx:277 (ExplainerBody)
- scenario: Pause an explainer and switch the OS between light and dark → the surrounding CSS updates, but the canvas uses colors read during its last draw. With no redraw driven by the theme, the old pixels remain until some other input changes.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/hooks.ts
- size: function
- cause: canvas redraw has no color-scheme dependency
- confidence: sure

## A reduced-motion change is ignored by mounted explainers
- where: site/src/explainers/kit/hooks.ts:5 (useReducedMotion)
- scenario: Enable the operating system's reduced-motion setting while an explainer autoplays → the current demo keeps animating. The hook only samples the media query on mount, and Explainer only uses it to initialize playing.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: reduced-motion preference captured only at initialization
- confidence: sure

## Number-line tick generation can lock up the page
- where: site/src/explainers/kit/draw.ts:40 (numberLine)
- scenario: Draw the ruler with an unbounded numeric scale, such as from 0 to Infinity → the integer tick loop never finishes; even a large finite everyday scale such as counts up to one million attempts a million canvas labels. Tick work should be bounded by the available drawing width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tick count tied to numeric range without a bound
- confidence: sure

## Holding Space over a demo resumes browser scrolling
- where: site/src/explainers/kit/space.ts:22 (onKey)
- scenario: Hold Space while the body is focused and a demo is in view → the initial keydown toggles playback and suppresses scrolling, but repeated keydowns return without preventing the browser's Space scroll. The demo shortcut should consume those repeats without toggling again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: repeat guard runs before default prevention
- confidence: sure

## Space toggles playback inside plain-text editable content
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Type a space in a contenteditable="plaintext-only" element while a demo is visible → the selector misses the editor and the window handler prevents the space from being inserted and toggles playback. An editable target should retain the keystroke.
- evidence: read
- severity: low
- fix:
- size: line
- cause: editor detection omits plaintext-only
- confidence: sure

## Track and repeat preferences diverge between explainers on the same page
- where: site/src/explainers/kit/Explainer.tsx:149 (ExplainerBody)
- scenario: On the Time page, hide tracks or change repeat mode on one of the two mounted explainers → its sibling retains the previous state, despite the preferences being described as applying to every explainer. It can then overwrite the shared preference based on its stale state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared storage with unsynchronized component state
- confidence: sure

## Once playback stops before the frame reaches the end
- where: site/src/explainers/kit/Explainer.tsx:220 (ExplainerBody)
- scenario: In Once mode use the debug panel to slow the main mix near the end → the proposed RAF playhead crosses duration while Player.at reports a frame short of duration. show follows that earlier frame, but the callback still stops playback immediately. Once should stop when the actual playhead reaches the end.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stopping condition checks requested time before observing actual frame
- confidence: sure

## Timeline tracks drop explicit CSS voice colors
- where: site/src/explainers/kit/Timeline.tsx:111 (Timeline)
- scenario: Define a voice with color '#c00', which VoiceDef supports → the timeline sets data-color but the stylesheet only maps v1 through v5 to --track, so its weight and curve use the generic gray. Tracks should preserve explicit colors.
- evidence: read
- severity: low
- fix: site/src/styles/timeline.css
- size: line
- cause: track color passed only through slot-based selectors
- confidence: sure

## The timeline does not handle both pairs of slider arrow keys
- where: site/src/explainers/kit/Timeline.tsx:73 (Timeline)
- scenario: Focus the Time slider and press ArrowUp or ArrowDown → the page can scroll instead of moving the playhead. A slider should increment on Up and Right, and decrement on Down and Left.
- evidence: read
- severity: low
- fix:
- size: line
- cause: key map covers only horizontal arrows
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts

<!-- done: 18 findings, files read: 6 -->
