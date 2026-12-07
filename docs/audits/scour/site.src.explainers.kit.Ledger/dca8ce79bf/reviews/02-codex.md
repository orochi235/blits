## The explainer kit defines an independent demo clock
- where: site/src/explainers/kit/scene.ts:3 (FRAME)
- scenario: Open a kit explainer that hides frames or rebases its mix. The kit advances a separate 60 Hz explainer frame counter and exposes separate explainer and mix times, so the time shown and used to schedule events can diverge from the mix clock. CLAUDE.md requires the mix or transport to own demo time.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/courses.ts
- size: design
- cause: independent frame-based timebase
- confidence: sure

## Toggling a ledger checkbox removes keyboard focus
- where: site/src/explainers/kit/ledger-rows.ts:25 (rows)
- scenario: Tab to a checked voice and press Space. Its row key changes from `voice <index>` to `off <name>`, so React unmounts the focused checkbox and the user cannot press Space again to restore the voice without navigating back. A switch should retain focus across both states.
- evidence: read
- severity: medium
- size: function
- cause: checkbox key depends on playback state
- confidence: sure

## Secondary mouse presses scrub and pause the explainer
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Right-click the timeline to open the browser context menu, or middle-click it. The pointer handler captures the pointer and calls seek, which pauses and jumps the running explainer. Only a primary-button or touch drag should start scrubbing.
- evidence: read
- severity: medium
- size: line
- cause: unfiltered pointer button
- confidence: sure

## Same-named voices without a track collapse into one timeline row
- where: site/src/explainers/kit/courses.ts:102 (tracksOf)
- scenario: Define two voices named Accent with different schedules and omit `spec.track` on both. The timeline merges them, takes their maximum weight, and drops their channel detail. The voice spec gives each untracked voice its own row. An untracked voice also collides with an explicit track bearing its name.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: display label doubles as track identity
- confidence: sure

## Tracks omit the frame shown at the end of a fractional run
- where: site/src/explainers/kit/courses.ts:29 (coursesOver)
- scenario: Change the Score tempo so the duration falls between two 60 Hz frames, then seek to End. Playhead samples the next frame, but coursesOver stops on the previous frame. The graph paths stop short of the right edge and never include the weights from the frame actually shown at End.
- evidence: read
- severity: medium
- size: function
- cause: sampler floors the endpoint while playback ceils it
- confidence: sure

## Constant color voices have no color band
- where: site/src/explainers/kit/courses.ts:74 (coursesOver)
- scenario: Use a single full-weight voice that paints a fixed red color across the entire run. Every sample has the same CSS color, so the course omits both the color channel and the band. A color-only track should display its authored color throughout the run.
- evidence: read
- severity: low
- size: function
- cause: color detection requires distinct sample strings
- confidence: sure

## The ledger shows live weights beside poses faded toward rest
- where: site/src/explainers/kit/Ledger.tsx:66 (Ledger)
- scenario: Leave the window while the Home explainer is playing with Pulse active. The settled view scales the solo and folded poses toward rest but keeps the original handles. The ledger still shows Pulse at full weight as its displayed contribution falls to zero. Weight and contribution should describe the same state.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: displayed weights read from handles outside the settled view
- confidence: sure

## A timeline drag maps coordinates against a different box than the tracks
- where: site/src/explainers/kit/Timeline.tsx:59 (msAt)
- scenario: Click exactly at the left or right edge of a track. The wrapper has one-pixel side borders, so its bounding rectangle maps the track's first and last pixels slightly inside the duration. The pointer and drawn time disagree, and clicking the end of the graph can miss the final frame.
- evidence: read
- severity: low
- size: function
- cause: border-box coordinates used for content-box graphics
- confidence: sure

## Canvas color lookup returns inherited object properties
- where: site/src/explainers/kit/ink.ts:41 (readInk)
- scenario: An explainer passes a custom CSS variable value through from a preset named `constructor`. The lookup returns the Object constructor instead of passing the string through as promised. An inherited key such as `__proto__` similarly returns an object, which is not a canvas color.
- evidence: read
- severity: low
- size: line
- cause: prototype lookup in slot table
- confidence: sure

## Gaps in channel samples can display a distant value instead of the nearest one
- where: site/src/explainers/kit/courses.ts:124 (held)
- scenario: A numeric patch writes 0 at 0 ms, omits the channel for the next five frames, then writes 1 at 100 ms. The 83 ms sample is filled with 0 even though the 100 ms sample is nearest. The helper promises the nearest written value on either side.
- evidence: read
- severity: low
- size: function
- cause: forward fill after the first written sample
- confidence: sure

## Track samples can be plotted at times the player never reached
- where: site/src/explainers/kit/courses.ts:41 (coursesOver)
- scenario: A scene event pauses the mix with `mix.rate = 0` midway through the run. Player.at can return the earlier frame when sync leaves the mix there, but the sampler still labels its weights and channels with the requested later time. The timeline draws repeated observations across times at which they were never taken.
- evidence: read
- severity: medium
- size: function
- cause: sample coordinates come from requested time instead of returned frame
- confidence: sure

## Debugger seeks beyond the run put the slider outside its stated range
- where: site/src/explainers/kit/Timeline.tsx:56 (Timeline)
- scenario: Use the debug panel to advance a mix beyond the explainer's end. The player follows the mix, and the timeline uses the resulting time without a visual or accessibility clamp. The playhead moves beyond the tracks and the slider reports a value above its maximum. The displayed slider position should stay within its range.
- evidence: read
- severity: low
- size: function
- cause: unchecked playhead time in visual and ARIA values
- confidence: likely

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/scene.ts

<!-- done: 12 findings, files read: 6 -->
