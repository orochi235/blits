## A nested fling can move the losing axis on release
- where: src/fling.ts:345 (up)
- scenario: A horizontal child captures after a 10 px move with 1 px of vertical travel. The next event is pointerup over the child with 8 px of vertical travel, which bubbles to the vertical parent. The parent's up handler starts its pending drag directly, moves its subject, and pushes a velocity even though the child won. By the time the parent's listener runs, the child's up handler has already deleted its capture record, so the parent's pending drag needs to have remembered that it lost.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: release bypasses drag ownership arbitration
- confidence: sure

## A primary pointer of another device can replace an active press
- where: src/fling.ts:257 (down)
- scenario: On a touchscreen laptop, hold a finger down without crossing the drag threshold and click the same element with the mouse. Both events can have isPrimary true because primary status is per pointer type. The mouse press ends the finger's press and takes over, even if the finger still holds implicit capture and is about to drag.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: primary status treated as global
- confidence: sure

## Releasing the left mouse button can leave a drag running on the right button
- where: src/fling.ts:328 (move)
- scenario: Start a captured left-button drag, press the right button, then release the left button while keeping the right button held. Pointer Events report the intermediate button changes as pointermove and send pointerup only when the last button is released. Fling keeps following and can throw on the later right-button release instead of ending on the release of the initiating button.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: initiating button release is ignored during capture
- confidence: sure

## A stand-in can steal a nested drag when it omits the optional capture query
- where: src/fling.ts:231 (start)
- scenario: Use nested stand-ins with setPointerCapture and releasePointerCapture backed by a shared holder table but without the optional hasPointerCapture method. A child starts a horizontal drag, then a bubbling move crosses the parent's vertical threshold. The sweep deletes the child's live entry because it cannot query it, and the parent takes capture. A stand-in that provides the query preserves the child's drag for the same sequence.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: an unavailable capture query is treated as capture loss
- confidence: sure

## Retargeting home can recreate a subject dropped during release
- where: src/fling.ts:169 (letGo)
- scenario: Hold a spring away from its configured home, let the mix become inert while held, and release it. If an onWake listener drops the subject when the home retarget wakes the mix, the subsequent push still executes. The motion change allocates a slot again for the dropped subject, leaving state and an old gesture's velocity behind.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: subject liveness is checked only before retargeting
- confidence: sure

## An outward reversal moves a subject caught beyond an edge
- where: src/fling.ts:196 (carry)
- scenario: Catch a glide at 120 with a hard edge at 100 and the pointer at 0. Move the pointer inward to -10, putting the subject at 110, then reverse outward to -5. The subject moves back to 115 while it is still past the edge. The documented outward hold should keep it at 110.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: outward travel is measured from the press instead of the previous hold
- confidence: sure

## Removing a captured element can retain it until an unrelated drag
- where: src/fling.ts:44 (captors)
- scenario: Remove a draggable element during capture, then leave the rest of the application open without starting another fling. As the removal case in test/fling.test.ts describes, the browser reports lost capture at the document, so the detached element's listener never ends the drag. The next-start sweep cannot run, and the module-level map continues to hold the detached element and its listeners. The drag also misses its rest or home release.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: detached capture cleanup depends on a subsequent drag
- confidence: sure

## A fixed-width track accepts a union that includes another sample width
- where: src/fling/track.ts:41 (track)
- scenario: Create track<[number, number] | [number, number, number]>({ axes: 2 }) to consume positions from a source that can switch between planar and spatial coordinates. The options type permits axes 2 and the resulting add type permits the three-coordinate position, which then throws even though the configured track can only consume planar samples.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: a union of tuple lengths does not constrain the returned sample type
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts
<!-- done: 8 findings, files read: 2 -->
