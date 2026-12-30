## Releasing a captured child drag can fling its parent too
- where: src/fling.ts:345 (up)
- scenario: Put a horizontal fling inside a vertical one. Press at (0, 0), move to (10, 1) so the child captures, and release at (10, 10) within 40 ms, with no intervening move. The captured pointerup bubbles. The parent still has the original press, and its up handler clears slop and moves and pushes the vertical subject without checking who won. Only the child should drag and fling.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: release bypasses drag ownership and child releases ownership before bubbling completes
- confidence: sure

## A primary pointer of another device type can end a live press
- where: src/fling.ts:257 (down)
- scenario: Hold the mouse button down on a fling, before moving 4 px, then touch the same element on a touchscreen laptop. The first touch is primary for the touch pointer type while the mouse is still down. The uncaptured branch treats that new primary as proof of a missed mouse release and replaces the mouse press. Moving the still-held mouse thereafter does nothing even though it was the first pointer.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: missed-release heuristic treats primary as global across pointer types
- confidence: sure

## A capture-capable stand-in can lose its drag to a nested fling
- where: src/fling.ts:231 (start)
- scenario: Nest two PointerTarget adapters that forward setPointerCapture and releasePointerCapture to DOM elements and omit the optional hasPointerCapture method, as the stage stand-in in test/fling.test.ts also does. On a diagonal move crossing both thresholds, the child captures first. When the same event reaches the parent, start deletes the child's ownership entry because the optional query returned undefined. The parent takes capture and also moves its subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing capture query is treated as lost capture
- confidence: sure

## Moving an edge can leave a caught drag anchored at the original press
- where: src/fling.ts:220 (resize)
- scenario: Catch a glide at 1060 with upper bound 1000 and give 120. Drag inward 20 px to 1040, then move the upper bound to 1010 while the pointer stays still. The resize sees carry still return 1040 and skips regripping. Drag back outward 10 px and the subject moves to 1050 because it is still anchored at 1060. The bounds-change and caught-drag decisions require it to stay at 1040 when dragged outward from the new grip.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equal current output skips resetting the grip after the limiting edge changes
- confidence: sure

## Sending a spring home can recreate a subject dropped during release
- where: src/fling.ts:176 (letGo)
- scenario: Drag a spring with home set, let the mix settle with the spring held, and release while an onWake listener drops the subject. The home write wakes the listener and drops the run. The following push still runs, and Motions.change takes a fresh slot and can revive the subject. The release should leave the dropped subject forgotten, just as it does when the drop happens before release.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject existence is checked before the home write but not after its wake listeners
- confidence: likely

## Recovery from a missed release can start a press after teardown
- where: src/fling.ts:269 (down)
- scenario: Use a spring with home on a pointer target without capture. Drag it away from home, let the mix settle while it is held, and let the pointer up outside the target. On the next press, rest ends the stale drag and its writes wake a host that calls the returned teardown, as in the onWake teardown pattern in test/lifecycle.test.ts. At that point drag is already undefined. The still-running down handler then installs a fresh drag and holds the spring at the new press position with all listeners removed. The spring should finish letting go and head home.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: down resumes after synchronous teardown during stale-drag recovery
- confidence: sure

## Holding a spring can recreate a subject dropped on wake
- where: src/fling.ts:158 (hold)
- scenario: Press a spring and let the mix settle while it is held. On the next drag move, the set wakes a host whose listener drops the subject. The pointer drag is still current, so hold then writes a new spring target. Motions.change allocates a fresh slot for that write, leaving motion state for the dropped subject. The target write should stop once the subject is dropped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: guard between motion writes checks the drag but omits subject lifetime
- confidence: likely

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 7 findings, files read: 2 -->
