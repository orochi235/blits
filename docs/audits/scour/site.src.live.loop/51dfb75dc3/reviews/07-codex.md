## An inert mix can sleep before its focus fade-in finishes
- where: site/src/live/loop.ts:160 (loop)
- scenario: Pause a demo's steady mix by setting its rate to zero, then blur long enough for its gain to reach zero. On focus, the first frame raises gain partway and syncs. The paused mix can report inert after that sync, so the loop stops requesting frames and leaves the demo dim until something wakes it. The focus ramp should finish even when the mix clock is stationary.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: line
- cause: the sleep check ignores an active gain ramp
- confidence: sure

## A mix parked during a focus fade can keep its dimmed gain after focus returns
- where: site/src/live/settle.ts:39 (fadeToRest)
- scenario: In the threshold wipe demo, change maps and seek to just before the change. Resume playback and blur so the tape replays the change during the fade to rest. The first map receives reduced gain before its mix parks. Focus the window and let the second map's gain rise. Seeking back to the first map now shows it dimmed because its parked mix missed the rise. Either map should draw at full gain once the focus fade has finished.
- evidence: read
- severity: medium
- fix: site/src/live/settle.ts
- size: function
- cause: gain changes are left on mixes removed from the current selection
- confidence: likely

## Resizing the canvas can move the pointer halo away from a stationary cursor
- where: site/src/live/start/field.ts:41 (field)
- scenario: Resize the browser or adjust a split view while the cursor stays inside the canvas. The next clear reads the new width and draws the dots at their new positions, but the pointer signal still uses coordinates normalized against the old rectangle. With no pointer motion or scroll, dots swell at the old relative position instead of under the cursor.
- evidence: read
- severity: low
- fix: site/src/live/start/field.ts
- size: function
- cause: geometry changes do not refresh the pointer coordinates
- confidence: sure

## A scrubber input without a pointer or DOM focus can leave playback held
- where: site/src/live/play.ts:130 (timeline)
- scenario: Use an assistive-technology range adjustment on the Scrubbing guide's slider without giving it DOM focus. An input followed by change seeks and sets held, but the default timeline has no change handler. With no pointer to release and no slider focus to lose, the demo keeps skipping sync even after the adjustment is complete. A completed adjustment with no active pointer or focused keyboard interaction should release the clock.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: every input acquires a hold regardless of its release path
- confidence: likely

## Undoing the fake clock restores unrelated test spies
- where: site/src/live/test-clock.ts:29 (fakeClock)
- scenario: A test spies on a canvas method for its fixture, then installs fakeClock around a demo run. Calling the returned undo while the fixture is still in use restores the canvas method along with document.hasFocus because it calls vi.restoreAllMocks. Undoing the clock should leave the fixture's spy installed for subsequent calls.
- evidence: read
- severity: low
- fix: site/src/live/test-clock.ts
- size: line
- cause: global mock restoration in clock teardown
- confidence: sure

## Files read

site/src/live/handoff.ts
site/src/live/loop.ts
site/src/live/play.ts
site/src/live/settle.ts
site/src/live/start-canvas.ts
site/src/live/start-dom.ts
site/src/live/start/field.ts
site/src/live/start/row.ts
site/src/live/test-clock.ts

<!-- done: 5 findings, files read: 9 -->
