## A nested fling that lost the drag can still move on release
- where: src/fling.ts:345 (up)
- scenario: Put a horizontal fling inside a vertical one. Drag horizontally far enough for the inner element to capture, then release with a vertical displacement of at least 4 px, with no preceding move that crosses the vertical threshold. The captured pointerup bubbles through the outer element. Its pending press becomes a drag in up, moves the outer subject and can fling it too. Only the inner subject should move.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release starts a drag without checking who won it
- confidence: sure

## A second primary pointer can replace a press that is still held
- where: src/fling.ts:257 (down)
- scenario: On a touchscreen laptop, hold a finger down on the fling before it has moved 4 px, then press the mouse on the same target. Both pointers are primary for their respective pointer types. The mouse press resets the live touch press so moving the finger no longer drags the subject. The first active pointer should keep the gesture.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: primary status treated as global across pointer types
- confidence: sure

## Releasing the initiating mouse button can leave the subject dragging
- where: src/fling.ts:327 (move)
- scenario: Start and capture a drag with the left mouse button, press the right button too, then release the left while holding the right. The browser reports the left release as a pointermove with buttons equal to 2, and sends pointerup only when the last button lifts. The subject keeps tracking the mouse until the right button is released instead of ending the left-button drag.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: move ignores the initiating button's state
- confidence: sure

## A nested stand-in can steal an active capture when the capture query is omitted
- where: src/fling.ts:234 (start)
- scenario: Use nested PointerTarget adapters like stage() in test/fling.test.ts that implement setPointerCapture and omit the optional hasPointerCapture. The inner horizontal fling starts and captures. When a later move bubbles and crosses the outer vertical threshold, start deletes the inner owner's entry because the query returns undefined. The outer fling then starts and requests capture too, despite the inner fling having started first.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: absent capture query treated as proof of lost capture
- confidence: sure

## An element reattached after losing capture can drag on hover
- where: src/fling.ts:327 (move)
- scenario: Capture a mouse drag, remove the target from the document, release while it is detached, then reinsert the same element with its listeners still installed. The capture-loss event goes to the document for a removed captor, the case modeled at the end of test/fling.test.ts. The saved captured flag still suppresses the buttons-equals-zero check, so hovering over the reinserted target moves the subject using the old drag. The first buttonless move should end the stale drag at rest.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stale capture flag overrides reported button state
- confidence: sure

## Track's tuple overload accepts samples of a width its options rule out
- where: src/fling/track.ts:41 (track)
- scenario: A drag surface that switches between a horizontal mode and a two-axis mode emits positions typed as [number] | [number, number]. A caller can configure track<[number] | [number, number]>({ axes: 2 }) and feed the same stream to add. Both sample widths typecheck, but switching to horizontal throws at add. The tuple overload should reject mixed known widths for a single fixed-width tracker.
- evidence: read
- severity: low
- fix:
- size: design
- cause: indexing a tuple union's length loses the sample-width constraint
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 6 findings, files read: 2 -->
