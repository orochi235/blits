## A nested parent can move and fling on the child's pointerup
- where: src/fling.ts:345 (up)
- scenario: Put a horizontal fling inside a vertical fling. Press in the child, move 12 px horizontally and 1 px vertically so the child captures, then release at y = 5 without another pointermove. The captured pointerup bubbles to the parent. Its pending press passes the slop test in up and moves and flings the vertical subject even though the child won the drag. The parent should end its press at rest.
- evidence: read
- severity: medium
- size: function
- cause: pointerup bypasses drag ownership arbitration
- confidence: sure

## A primary pointer of another type replaces a live press
- where: src/fling.ts:257 (down)
- scenario: On a touchscreen laptop, press the mouse button over the target and hold it still, then touch the same target with the first finger. The finger is primary among touch pointers even while the mouse is still pressed. Before the mouse crosses slop, down treats the touch as proof of a missed mouse release and replaces the mouse press, so subsequent mouse movement is ignored.
- evidence: read
- severity: medium
- size: design
- cause: primary status is scoped to pointer type
- confidence: sure

## Nested stand-ins lose ownership when they omit the optional capture query
- where: src/fling.ts:233 (start)
- scenario: Use nested PointerTarget stand-ins like stage() in test/fling.test.ts, with setPointerCapture but no hasPointerCapture. Dispatch a move first to the child and then to the parent, with both followed axes past slop. The child records its capture, but the parent's start deletes that record because the missing query returns undefined. Both flings start and move their subjects instead of the child retaining ownership.
- evidence: read
- severity: low
- size: line
- cause: unknown capture status treated as lost
- confidence: sure

## A press can recreate a subject dropped by its wake listener
- where: src/fling.ts:300 (down)
- scenario: Use the idle glide and onWake setup from the press teardown case in test/lifecycle.test.ts, but have onWake call m.drop(part) without unbinding the element. The initial zero push wakes the mix and the listener drops the subject. The drag record still matches, so down calls hold, whose set writes motion state for the forgotten subject again. The press should stop writing once the subject has been dropped.
- evidence: read
- severity: medium
- size: function
- cause: drag identity checked after a write without checking subject lifetime
- confidence: sure

## A reinserted target can drag on hover after losing capture while detached
- where: src/fling.ts:327 (move)
- scenario: Start a mouse drag on an element, detach it, release the mouse elsewhere, then reinsert the same element with its listeners still attached. As in the removed-captor case in test/fling.test.ts, the element does not hear lostpointercapture. On the next hover move with buttons = 0, the stored captured flag is still true. The handler moves the subject as if the mouse were held, although the browser no longer reports capture and the pointer is up.
- evidence: read
- severity: medium
- size: function
- cause: stale capture flag suppresses missed-release detection
- confidence: sure

## A primary mouse drag continues after releasing the primary button if a secondary button is held
- where: src/fling.ts:327 (move)
- scenario: Start dragging with the left mouse button, hold the right button too, then release the left while keeping the right held. Pointer Events report the chord change as a move with buttons = 2 and defer pointerup until the last button goes up. The fling continues following movement and releases on the right button, even though the primary-button drag has already ended.
- evidence: read
- severity: low
- size: function
- cause: release detection follows the pointer rather than the initiating button
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 6 findings, files read: 2 -->
