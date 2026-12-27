## Switching from docked to a closed floating panel leaves page picking armed
- where: packages/panel/src/ui/Panel.tsx:59 (Panel)
- scenario: Render a docked Panel with the default closed floating placement, arm picking, then switch the same Panel to floating. The pill replaces the sidebar without calling toggleOpen or tearing down the source subscription, so the next page click can still pick a subject with no pick control visible. Hiding the sidebar should disarm the pick this panel owns, as explicitly collapsing it does.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: disarm tied to explicit collapse rather than sidebar visibility
- confidence: sure

## A pen leaving a row can erase a mouse hover that is still active
- where: packages/panel/src/ui/Side.tsx:94 (Side)
- scenario: Hover one row with a mouse and a second with a hovering pen on the same panel, then move the pen out of the panel while leaving the mouse still. The pen overwrites the panel's one hover slot, then clears it on exit. The outline should return to the row the mouse still hovers.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: hover ownership keyed by viewer without pointer identity
- confidence: sure

## Scaled containing blocks break placement and drag coordinates
- where: packages/panel/src/ui/place.ts:81 (originOf)
- scenario: Render a floating Panel inside an app wrapper with transform: scale(0.5), then drag it. The wrapper scales CSS left and top before getBoundingClientRect reports them, but originOf subtracts the unscaled CSS offsets and style applies viewport deltas as CSS offsets. The rendered panel falls behind the pointer and may jump when remeasured. The screen-space position must be converted to the containing block's coordinate space.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: translation-only conversion between containing-block and viewport coordinates
- confidence: sure

## A moving containing block can carry the panel offscreen without a measurement
- where: packages/panel/src/ui/place.ts:113 (usePlace)
- scenario: Place a floating Panel in a positioned wrapper with a CSS transform, then slide the wrapper away using a translate transition. No scroll, resize or panel box resize is required, so the cached origin remains unchanged and the panel moves offscreen with the wrapper. The panel should honor its viewport placement as the containing block moves.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: box size observation used to detect position changes
- confidence: sure

## The history note promises stepping before the agent has established it is available
- where: packages/panel/src/ui/Panel.tsx:238 (Notes)
- scenario: Select a synced mix with no tape and rate 0, with no rate ramp in progress. While the clock is free its reading omits canStep, so the note says playback and stepping are available while held. Hold the clock and the agent reports canStep false, which disables Step. The free-clock note should avoid promising a capability the reading has not established.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: missing capability interpreted as affirmative in free-clock readings
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
packages/panel/src/ui/time.ts
<!-- done: 5 findings, files read: 6 -->
