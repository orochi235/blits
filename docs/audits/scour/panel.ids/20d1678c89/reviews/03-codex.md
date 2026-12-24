## A pick callback can cancel picking and still have its click intercepted
- where: packages/panel/src/picking.ts:139 (onClick)
- scenario: A mounted panel's custom pick callback unmounts the panel while resolving a page click and returns a subject. The running handler still prevents the page's default action and stops propagation after picking has been canceled. A canceled pick should leave the click alone.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing cancellation check after the custom callback
- confidence: sure

## Pointer capture can outline and pick a subject away from the pointer
- where: packages/panel/src/picking.ts:127 (onMove), packages/panel/src/picking.ts:139 (onClick)
- scenario: A registered DOM subject captures a pointer on pointerdown, as touch targets can do implicitly. With picking armed, move over another registered subject and release while capture is active. Captured events follow the capture target's path, so the immediate hover and click can resolve the capture target even though the point is on the other subject. The animation-frame refresh already uses the actual point and can disagree with the move handler.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: using the captured event path as a hit-test result
- confidence: sure

## The selection outline is hidden behind a modal dialog
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: Open a native dialog with showModal() and hover a subject row in the DevTools panel for an element inside that dialog. The outline is appended to the document root, below the dialog's top layer even at the assigned z-index. The outline should be visible over the element inside the open dialog.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: drawing the overlay outside the browser top layer
- confidence: sure

## Moving the panel away from a stationary pointer leaves page hover blank
- where: packages/panel/src/picking.ts:124 (onMove)
- scenario: Arm picking, move the pointer over the panel, and move the panel away with the keyboard or programmatically while the pointer stays still. Entering the panel discarded the coordinates and stopped hover following, so the registered subject newly exposed under the pointer gets no outline until the pointer moves. The refresh already checks whether the current hit is inside the panel and can keep tracking the point without picking through the panel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dropping the last point when the panel occludes it
- confidence: sure

## A throwing row outline can leave the pick control showing that it is armed
- where: packages/panel/src/picking.ts:167 (arm)
- scenario: While picking is armed, hover a subject row and press Escape after the application's outline callback starts throwing for that subject. Disarming removes the listeners, then leave() redraws the row and throws before arming(false) can tell the UI. The control continues to display an armed state even though subsequent page clicks cannot pick.
- evidence: read
- severity: low
- fix:
- size: function
- cause: running the app's outline callback before publishing disarm
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
packages/panel/src/pose.ts
packages/panel/src/samples.ts

<!-- done: 5 findings, files read: 5 -->
