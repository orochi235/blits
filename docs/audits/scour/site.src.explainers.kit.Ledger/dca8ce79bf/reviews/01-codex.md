## A secondary mouse press scrubs and pauses the explainer
- where: site/src/explainers/kit/Timeline.tsx:90 (Timeline)
- scenario: Right-click an idle timeline to open the browser context menu → pointerdown captures the mouse and seeks, which also pauses playback. Scrubbing should start with the primary button.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing pointer button check
- confidence: sure

## The timeline can merge distinct voices that share only a display name
- where: site/src/explainers/kit/courses.ts:102 (tracksOf)
- scenario: Cue two voices named Accent with different patches and no explicit track → the timeline shows a single maximum-weight band and drops both channel curves. Each voice should have its own track unless the scene assigns both to the same track.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: grouping by display name
- confidence: sure

## Numeric tracks keep an old value across gaps even when a later sample is closer
- where: site/src/explainers/kit/courses.ts:124 (held)
- scenario: A channel writes 0, omits three samples, and then writes 1 → even the sample immediately before 1 is filled with 0, despite the helper's nearest-sample rule. The curve shifts the transition later.
- evidence: read
- severity: low
- fix:
- size: function
- cause: forward fill ignores the next sample
- confidence: sure

## Canvas color lookup can return inherited properties instead of CSS colors
- where: site/src/explainers/kit/ink.ts:41 (readInk)
- scenario: Resolve the non-slot color string `constructor` or `__proto__` → the accessor returns an inherited function or object despite its string return type. The accessor promises to pass through every non-slot string.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unchecked prototype lookup
- confidence: sure

## Switching a voice from the keyboard drops focus from its checkbox
- where: site/src/explainers/kit/ledger-rows.ts:26 (rows)
- scenario: Tab to Pulse on the Home explainer and press Space → its row changes from a voice-index key to an off-name key. React replaces the focused checkbox, so a second Space cannot turn Pulse back on without refocusing it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: switch row identity depends on playback state
- confidence: sure

## The timeline playhead and slider value can go past the end after a debugger seek
- where: site/src/explainers/kit/Timeline.tsx:55 (Timeline)
- scenario: Use the panel to seek a paused explainer past its declared duration → the playhead follows the debugger time and the timeline uses it directly for both CSS and ARIA. The marker can leave the strip and the slider announces a value above its maximum.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded display time
- confidence: sure

## Zero-weight voices draw a filled strip as though they contribute
- where: site/src/explainers/kit/Timeline.tsx:47 (Timeline)
- scenario: Set a voice's weight to 0 in the Channel explainer or inspect the Score before a delayed voice enters → the weight area still fills the bottom tenth of its lane. The weight band should collapse to zero at zero weight.
- evidence: read
- severity: low
- fix:
- size: line
- cause: positive inset on a baseline-filled area
- confidence: sure

## The track sampler omits the terminal frame of runs that end between frame ticks
- where: site/src/explainers/kit/courses.ts:29 (coursesOver)
- scenario: Set a run to 1005 ms with a voice transition at 1002 ms → seeking to End plays the next frame and shows the transition, but the track stops at 1000 ms and never samples it. The track should cover the terminal state that End displays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: floor-only sampling disagrees with end seek
- confidence: sure

## Ledger columns can show inherited object members for values a voice never wrote
- where: site/src/explainers/kit/Ledger.tsx:69 (Ledger)
- scenario: Declare a channel named `constructor`, then show a voice that writes another channel → the empty solo pose resolves the inherited Object constructor, so the cell shows a function or passes it to the formatter. An absent channel should show the missing-value placeholder.
- evidence: read
- severity: low
- fix:
- size: function
- cause: prototype lookup on pose records
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/scene.ts
<!-- done: 9 findings, files read: 6 -->
