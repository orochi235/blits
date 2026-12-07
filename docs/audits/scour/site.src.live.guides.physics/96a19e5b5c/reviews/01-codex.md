## Tidy repeats the same command when clicked twice during a transition
- where: site/src/live/guides/physics.ts:91 (demo click handler)
- scenario: Click Tidy and click again before the authored weight crosses 0.5 → both clicks set the target to 1, so the second click cannot reverse the transition. The same problem occurs when letting go.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle reads interpolated weight instead of target
- confidence: sure

## Widening the canvas can move boxes above the visible stage
- where: site/src/live/guides/physics.ts:107 (demo frame callback)
- scenario: Mount at 320 px and widen the canvas to 640 px while boxes are falling from the upper spawn row → the same 4.2 m spawn height maps to 336 px above the floor on a 260 px canvas. The width correction also scales vertical positions and sizes, so boxes can disappear above the stage and the contact surface moves relative to the drawn floor.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: horizontal resize ratio applied to a fixed-height viewport
- confidence: sure

## Offline switch changes unrelated query clients and can overwrite later connectivity changes
- where: site/src/live/guides/status-lights.ts:118 (demo)
- scenario: Use Offline in the demo while another mounted QueryClient is fetching on the page → the process-wide online state changes for both. If the second client or browser changes connectivity before the demo is reset, teardown writes the demo's old snapshot over the newer state. A demo mounted while the browser is already offline also starts with an unpressed Offline button despite paused requests.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: demo owns a snapshot of shared network state
- confidence: sure

## Seeking the status lights leaves the query labels and pending replies on the live timeline
- where: site/src/live/guides/status-lights.ts:104 (demo)
- scenario: Wait for a query to succeed, then use the debug panel to seek to a frame when it was fetching → the historical mix can show the fetching light while its adjacent label still says success, idle. Seeking also cannot restore the consumed reply or the query observer's busy handle bookkeeping, so the historical state is inconsistent on resumption.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/status-lights/lights.ts
- size: design
- cause: mix history excludes query state and reply lifecycle
- confidence: sure

## A pending reply can lose the frame loop after a panel seek
- where: site/src/live/guides/status-lights.ts:130 (demo frame callback)
- scenario: Let the opening fetches finish, click Fetch, and seek back to a quiet frame before the new fetch → the pending reply stays queued with its original due time, but the restored mix has no busy pulse. The default loop can sleep with the reply still outstanding and no advancing mix time to reach it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: frame sleep ignores pending query work
- confidence: likely

## The scrubber offers times before the mix was created
- where: site/src/live/guides/scrubbing.ts:88 (demo frame callback)
- scenario: Load the guide or click Run again after the page has been open for 30 seconds, then drag left → the slider offers about ten seconds of timestamps although the mix was born on the first new frame. Selecting an earlier timestamp makes seek throw and the input handler has already set held, suspending sync until change.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: slider minimum ignores the mix history horizon
- confidence: sure

## The scrubber reoffers discarded history after a backward seek
- where: site/src/live/guides/scrubbing.ts:88 (demo frame callback)
- scenario: Let the mix run for more than ten seconds, drag several seconds back, release, then drag to the new left edge → the slider minimum moves back with the current time, but the transport's retained-history floor never moves back. The newly offered timestamps throw on seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rolling slider bound ignores the monotonic history floor
- confidence: sure

## Fault toggles change the behavior of earlier patch instances
- where: site/src/live/guides/patch-library.ts:132 (recue)
- scenario: Turn on Change the subject, then seek to before it was turned on → the earlier flicker patch still reads the current fault set and mutates the live subject. The fading outgoing patch also starts exhibiting the new fault as soon as the toggle changes, before that patch has finished fading.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: patch callbacks capture the mutable toggle set
- confidence: sure

## Pointer glow uses the current pointer when probing historical frames
- where: site/src/live/guides/patch-library.ts:119 (demo pointer handlers)
- scenario: Hover over a bulb, move out of the stage, then seek back to the hover in the panel → the proximity patch reads the same host pointer object, now with x set to FAR, so the historical near glow is lost. Measuring the bulbs on pointer moves also changes the coordinates used by older frames.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/glow.ts
- size: function
- cause: mutable patch inputs live outside the tape
- confidence: sure

## The panel button can stay enabled after the panel loads
- where: site/src/live/guides/debugging.ts:141 (demo)
- scenario: Open the guide with ?panel on a slow load where the panel chunk mounts more than a second after the demo → both checks miss it and the button keeps saying Open the debug panel. Clicking then only updates the button because the panel is already mounted.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one delayed check for asynchronous mounting
- confidence: sure

## Incomplete tidy rows are left-aligned in a full row's slots
- where: site/src/live/guides/physics-spots.ts:18 (spotsFor)
- scenario: Tidy twelve boxes on a 640 px canvas → the 16 m world has room for 22 columns, so the sole row uses just the twelve leftmost slots and centers around x = 4.5 m instead of x = 8 m. At narrower widths the same error affects a partially filled last row.
- evidence: read
- severity: low
- fix:
- size: function
- cause: row origin uses column capacity instead of occupancy
- confidence: sure

## The fake server schedules replies from the drawing callback
- where: site/src/live/guides/status-lights.ts:132 (demo frame callback)
- scenario: Start a fetch while the demo is playing → the due time is dispatched by the canvas-style render loop and is invisible to the mix's scheduling and history. CLAUDE.md requires demo frame callbacks to sync, probe, and draw, with timed behavior owned by blits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame-loop scheduling outside the mix
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts
site/src/live/guides/status-lights.ts

<!-- done: 12 findings, files read: 6 -->
