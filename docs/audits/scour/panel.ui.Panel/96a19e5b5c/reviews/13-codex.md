## Subject filtering conflates dotted and dotless I
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: With Turkish subject labels `kır` and `kir`, typing `kir` shows both. Uppercasing the dotless `ı` produces ASCII `I`, which lowercases to `i`. The filter should preserve the distinction between these letters when matching the lowercase query.
- evidence: read
- severity: medium
- size: function
- cause: uppercase round trip erases a letter distinction
- confidence: sure

## History notes promise stepping when the panel has disabled it
- where: packages/panel/src/ui/Panel.tsx:220 (Notes)
- scenario: Hold a previously synced mix whose own rate is zero and which has no history tape. The agent reports `canStep: false` and Clock disables the step button, while Notes says stepping is available while held. The note should reflect that stepping is unavailable for this mix.
- evidence: read
- severity: low
- size: function
- cause: capability copy ignores the clock reading
- confidence: sure

## A focusable host container prevents all panel dragging
- where: packages/panel/src/ui/place.ts:112 (usePlace)
- scenario: A host renders the floating Panel inside a `div tabIndex={-1}` used to manage dialog focus. Pressing the bare title bar or pill finds that outer div via `closest('[tabindex]')` and never starts dragging. Interactive descendants should block dragging while the host container leaves the drag surface usable.
- evidence: read
- severity: medium
- size: line
- cause: interactive ancestor search extends beyond the drag surface
- confidence: sure

## Two viewers of an older agent can acknowledge each other's scrubs
- where: packages/panel/src/ui/Clock.tsx:33 (useScrub)
- scenario: Two panels share a wire source connected to an agent that reports `HoldInfo.seek` without `seekAck`. Both scrub before the round trip returns and both send sequence 1. The first response clears both pending positions, so the second panel snaps to the first panel's position while its own seek is still in flight. The second panel should keep its pending position until its own seek is answered.
- evidence: read
- severity: medium
- size: function
- cause: viewer-local sequence counters feed a shared legacy acknowledgment
- confidence: sure

## A second wire viewer shows subjects after the mix has been deselected
- where: packages/panel/src/ui/state.ts:65 (reduce)
- scenario: In a panel using `wireSource`, select a mix with subjects, then choose “pick a mix” to deselect it. The agent sends the null pick without sending an empty subjects event. Open a second Panel on the same wire source while the first stays mounted. The wire replays the null pick and the previous mix's cached subjects. The reducer then exposes those rows in the second viewer even though no mix is selected.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts
- size: function
- cause: cached subjects survive a mix deselection
- confidence: sure

## A touch can clear a subject outline while the mouse remains over its row
- where: packages/panel/src/ui/Side.tsx:91 (Side)
- scenario: On a touchscreen laptop, hover over one subject with the mouse, tap a different subject with a finger, then lift the finger without moving the mouse. The touch pointer's enter replaces the mouse outline and its leave clears it. The mouse is still on the first row but receives no new enter, so its outline stays missing until the mouse crosses a row boundary.
- evidence: read
- severity: low
- size: function
- cause: pointer events from all devices share one hover slot
- confidence: sure

## A transformed host can leave the floating window outside the viewport
- where: packages/panel/src/ui/place.ts:86 (usePlace)
- scenario: Render the public floating Panel inside a host wrapper positioned 800 px from the left of a 1200 px viewport and given `transform: translateZ(0)`. The wrapper becomes the fixed-position containing block. The 640 px window is clamped using viewport coordinates, but its CSS left is applied relative to the wrapper. It extends past the right edge, leaving the native resize handle unreachable even when dragged as far left as the hook allows.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx
- size: design
- cause: viewport calculations assume viewport-relative fixed positioning
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 7 findings, files read: 5 -->
