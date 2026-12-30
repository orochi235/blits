## A nested fling can launch a second subject on the winning drag's release
- where: src/fling.ts:345 (up)
- scenario: Put an x fling on a child and a y fling on its parent. Press the child, move 10 px horizontally with no vertical travel, then release over the captured child 10 px farther down before another move is delivered. The child ends its winning drag and releases capture. The same pointerup bubbles to the parent, where up starts the pending y drag without checking who won, applies the final y travel, and pushes the parent at a nonzero velocity. Only the child won this gesture.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending releases bypass drag arbitration
- confidence: sure

## A valid capture stand-in loses ownership when it omits the optional capture query
- where: src/fling.ts:231 (start)
- scenario: Give nested PointerTarget stand-ins setPointerCapture and releasePointerCapture, but omit the optional hasPointerCapture. Feed both the same down and 10 px move, child first. The child starts and records capture, then the parent deletes that entry because the absent query returns undefined and starts its own drag on the same event. Both subjects move even though the child's capture succeeded first.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing capture query treated as proven loss
- confidence: sure

## A detached captor stays strongly referenced after the browser ends capture
- where: src/fling.ts:44 (captors)
- scenario: Start a drag on a DOM element and remove it during the drag. As the comment in start notes, the detached element doesn't hear the capture-loss event. Without a teardown call or another fling starting, the module map still retains the element and its listeners indefinitely, even after the pointer is released and the host has discarded the element.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: strong global capture entries depend on target events or a later drag
- confidence: sure

## A catch already beyond reach ignores an edge that moves farther inward
- where: src/fling.ts:210 (resize)
- scenario: With give 0, catch a glide springing back at 120 with an upper bound of 100. Shrink the upper bound to 80 and deliver a stationary pointermove. carry returns 120 and caught makes allowed true, so resize leaves the subject at 120 even though the upper edge moved in. The documented mid-drag bounds behavior brings it to 80 without adding release velocity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: catch exemption also applies to inward edge changes
- confidence: sure

## A primary mouse press replaces a live primary touch press before drag slop
- where: src/fling.ts:257 (down)
- scenario: Hold the first finger still on the target, then left-click it with a mouse before the finger moves 4 px. Both pointers are primary for their own pointer type, and the touch has no explicit capture yet. The mouse press ends the touch's pending drag, so the original finger cannot drag when it moves. A primary press of a different pointer type does not establish that the first pointer lifted.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: primary status treated as global across pointer types
- confidence: sure

## Teardown during missed-release recovery leaves a new press active with no listeners
- where: src/fling.ts:257 (down)
- scenario: Use a PointerTarget stand-in without capture and a motion adapter whose release write can call the returned teardown function. Start dragging, release outside the target, and press it again with the same pointer. The replacement press calls rest for the missed release, whose motion write tears down the listeners. The still-running down handler proceeds to install a new drag and writes to the motion after teardown. There are no listeners left to handle that press's move or release.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement press does not recheck teardown after ending the old drag
- confidence: sure

## Retargeting home can recreate a dropped subject through the following push
- where: src/fling.ts:169 (letGo)
- scenario: Release a spring configured with home. Give its mix an onWake listener that drops the dragged subject when it sees the home write. The initial read finds the subject and to wakes the listener, which drops it. letGo then calls push on the dropped subject, recreating its motion state despite the explicit check meant to prevent that.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: subject liveness checked before a write that can wake the host
- confidence: sure

## A mouse drag stays active after its initiating button is released during a chord
- where: src/fling.ts:327 (move)
- scenario: Start dragging with the left mouse button, then hold the right button and release the left one. The browser does not send pointerup until the last button is released. The following move has only the right button held and still moves the subject. Releasing the right button can launch it at that movement's velocity even though a right-button press alone cannot start a fling.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag tracks the pointer but loses the initiating button
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 8 findings, files read: 2 -->
