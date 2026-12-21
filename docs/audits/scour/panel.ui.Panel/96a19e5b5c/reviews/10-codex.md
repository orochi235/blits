## A stale reading can undo an optimistic scrub against an older agent
- where: packages/panel/src/ui/Clock.tsx:36 (useScrub)
- scenario: Use the documented wire connection to an older agent that omits both seek fields. Drag from 900 ms to 100 ms while an ordinary 900 ms reading is already in transit. The wire delivers a fresh object, so the panel treats it as the answer and moves the thumb back to 900 ms before the seek is processed. The thumb should be insulated from stale readings.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts
- size: design
- cause: object identity used as seek acknowledgment
- confidence: sure

## The timeline still offers an earlier hold's range after reconnecting to a replacement page
- where: packages/panel/src/ui/Panel.tsx:104 (Panel)
- scenario: A documented wire host keeps its Source and calls refresh after the remote page is replaced. Both pages have a single picked mix with ID 1 and report held clocks. The old page reached 60 s and the replacement reports a frontier of 2 s. With no intervening free reading or mix ID change, the panel keeps 60 s as the scrub maximum and offers positions outside the replacement hold's range.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts, packages/panel/src/protocol.ts
- size: design
- cause: no session boundary for hold state
- confidence: sure

## Touching one subject erases the outline of a different subject under the mouse
- where: packages/panel/src/ui/Side.tsx:91 (Side)
- scenario: On a touchscreen laptop, leave the mouse over one subject row and tap another row. Touch generates pointer enter and leave around the tap. Those events replace and then clear the mouse's outline even though the mouse never left its row. The row under the mouse should stay outlined.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: hover state shared across pointer types
- confidence: sure

## A focusable host wrapper disables dragging the floating panel
- where: packages/panel/src/ui/place.ts:112 (usePlace)
- scenario: Render a floating Panel directly inside a focusable host container such as a scroll region with tabIndex={0}. Press the blank bar or pill name and drag. The closest-interactive-element check finds the host wrapper outside the panel, so no drag starts. Controls inside the surface should block dragging while the empty surface stays draggable.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: interactive ancestor search escapes drag surface
- confidence: sure

## The grid menu cannot turn off a held mix's own grid on a shared transport
- where: packages/panel/src/ui/Clock.tsx:177 (GridSelect)
- scenario: Make two mixes on a shared transport with no transport grid and give the picked mix a 12 Hz grid through its documented grid option. Select “no grid” before taking the hold and it clears the mix grid. Make the same selection while held and it clears only the transport's already unset grid. The menu returns to 12 Hz. Other positive presets can conflict with the mix grid and be silently rejected. The control presents the picked mix's grid in both states.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, src/engine/mix/debug/hold.ts, src/types/watch.ts
- size: design
- cause: held command writes the transport grid instead of the displayed mix grid
- confidence: sure

## The history note promises stepping for an untaped clock that cannot step
- where: packages/panel/src/ui/Panel.tsx:220 (Notes)
- scenario: Hold a mix without a tape whose host rate is already zero, as in the agent's step-rate test when no history fallback is installed. The agent reports canStep false and Clock disables stepping, but Notes says “playback and stepping available while held.” The note should reflect the selected clock's capabilities.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: history note ignores the hold capability
- confidence: sure

## Subject search conflates distinct Turkish words containing dotted and dotless I
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: Label two subjects “kir” and “kır” and search for either full word. Both rows appear because uppercasing maps both vowels to I and lowercasing maps both back to i. Turkish case-insensitive search should keep the dotted and dotless letters distinct.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: locale-independent uppercase round trip erases dotless I
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
<!-- done: 7 findings, files read: 5 -->
