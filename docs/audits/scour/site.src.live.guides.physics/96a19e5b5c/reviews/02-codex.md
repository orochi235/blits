## Tidy positions leave partial rows off center
- where: site/src/live/guides/physics-spots.ts:18 (spotsFor)
- scenario: A 320 px canvas gives an 8 m world and 11 columns for 12 boxes. The last row's lone box sits at x=0.5 m instead of the documented row center at x=4 m.
- evidence: read
- severity: low
- fix:
- size: function
- cause: every row uses the full row's starting position
- confidence: sure

## The Tidy button cannot reverse the start of a transition
- where: site/src/live/guides/physics.ts:89 (demo setup)
- scenario: With the boxes tidied, click Let go twice quickly. Until the eased weight falls through 0.5, both clicks write 0, so the second click cannot retidy. The same problem occurs in the other direction. The control should reflect and toggle the requested destination as soon as it is selected.
- evidence: read
- severity: low
- fix:
- size: function
- cause: eased blend weight doubles as the toggle state
- confidence: sure

## Widening the physics canvas can move the boxes above its visible area
- where: site/src/live/guides/physics.ts:107 (demo frame)
- scenario: Load in a 320 px viewport, hold the world with an upper box at y=4.2 m, then widen the canvas to 640 px. The uniform scale doubles to 80 px/m and the box's center is drawn at y=-76 px. The view should keep the demo's existing field of play visible after resizing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: horizontal resize increases vertical scale in a fixed-height viewport
- confidence: sure

## Offline mode changes the online state of unrelated query clients
- where: site/src/live/guides/status-lights.ts:120 (offline click handler)
- scenario: Mount two instances while online and click Offline in one. Both clients now pause new requests, but only the clicked button reads pressed. Unmounting the other instance then forces both back online because it restores its mount-time snapshot. The control should apply to its own pretend server.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a demo-local toggle writes the process-wide online manager
- confidence: sure

## Scrubber offers times before the mix was started
- where: site/src/live/guides/scrubbing.ts:88 (demo frame)
- scenario: Scroll to the demo five seconds after opening the page. Its first sync uses the animation frame timestamp, so the mix is born around 5000 ms but the slider starts at 0. Drag to the left edge and seek throws instead of showing the first recorded pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the slider assumes the first sync happened at mix time zero
- confidence: sure

## A rewind lets the next scrub target history that was already discarded
- where: site/src/live/guides/scrubbing.ts:88 (demo frame)
- scenario: At mix time 30 seconds drag back to 25 seconds and release. The next frame sets the minimum near 15 seconds, even though the transport already discarded times below 20 seconds. A second drag into that newly offered range throws. The minimum should stay at the actual retained history boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slider history reach is calculated from the rewound time instead of the retained-history floor
- confidence: sure

## Switching faults changes flicker voices that were cued with older settings
- where: site/src/live/guides/patch-library.ts:132 (recue)
- scenario: Turn on Change the subject while the original clean flicker is playing. The outgoing voice starts mutating lamps during its fade, since its sampling callback reads the same mutable set. Seek to before the toggle and the old patch still sees today's fault selection. Each cued patch should retain the selections checked for it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: patch callbacks capture the mutable control set
- confidence: sure

## The fault checker advances the shared state before the live flicker starts
- where: site/src/live/guides/patch-library.ts:133 (recue)
- scenario: Enable Share one state. The checker steps the shared phase on its test subject, then the exact same patch supplies that already-stepped object to the running lamps. The fault should demonstrate sharing among the live subjects without importing the diagnostic run's state.
- evidence: read
- severity: low
- fix:
- size: line
- cause: diagnostic and live playback use one stateful patch instance
- confidence: sure

## The panel button stays enabled if panel loading finishes after the single check
- where: site/src/live/guides/debugging.ts:141 (demo setup)
- scenario: Open the guide with the panel enabled and its dynamic import takes more than one second after the demo starts. The panel appears but the button keeps saying Open the debug panel until clicked. The button should reflect the panel once it mounts.
- evidence: read
- severity: low
- fix:
- size: function
- cause: panel presence is sampled only at setup and one fixed timeout
- confidence: sure

## Seeking a status light leaves its text on the current query state
- where: site/src/live/guides/status-lights.ts:108 (cache subscription)
- scenario: Wait for Inbox to show success, idle, then use the debug panel to seek to a frame when its first request was fetching. The light shows the historical pending color and pulse while its text still says success, idle. Both representations should describe the same state.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: text follows live cache notifications while color and pulse follow mix history
- confidence: sure

## The debugging readout clips its weight column on narrow screens
- where: site/src/live/guides/debugging.ts:154 (demo frame)
- scenario: Open the guide on a 320 px phone and select a lamp. The fixed-width monospace readout puts the weight column beyond the stage's clipped edge, and the stage has no horizontal scrolling. The selected lamp's weights should remain readable.
- evidence: read
- severity: medium
- fix: site/src/styles/rig.css
- size: line
- cause: unwrapped readout inside an overflow-hidden stage
- confidence: sure

## A refused canvas context leaves a blank physics demo with no error message
- where: site/src/live/guides/physics.ts:47 (Rapier setup)
- scenario: If the browser cannot allocate a 2D context and returns null, Rapier can initialize successfully but setup exits with a blank canvas and a permanently disabled Tidy button. The demo should show its startup failure state.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing context takes the same early return as teardown
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts
site/src/live/guides/status-lights.ts

<!-- done: 12 findings, files read: 6 -->
