## Switching mixes on one held transport loses the scrub-back return point
- where: packages/panel/src/ui/Panel.tsx:59 (Panel subscription)
- scenario: Hold a taped transport with two mixes at 2 s, scrub to 1 s, and select its other mix. The agent keeps the same hold when the new mix belongs to it, but the panel resets the frontier and sets the slider's maximum to 1 s on the next reading. The retained 2 s point should remain available on the same held clock.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: frontier keyed to mix identity instead of hold identity
- confidence: sure

## The subject filter misses uppercase German labels containing sharp S
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: A subject is labeled STRASSE and the user searches for Straße. The inputs fold to strasse and straße, so the case-insensitive filter hides the matching subject.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: lowercase conversion without full case folding
- confidence: sure

## Moving within a subject row clears its outline while page picking is armed
- where: packages/panel/src/ui/Side.tsx:81 (Side)
- scenario: In the floating panel, enable pick and move onto a subject row, then move another pixel within that row. The row sends an outline on entry, but the armed page picker's capture-phase pointermove clears the outline on each move inside the panel. Staying in the row fires no further pointer-enter, so the subject loses its outline while still hovered.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: row hover and page picking overwrite a single outline
- confidence: sure

## A secondary mouse button can drag and persist the floating panel
- where: packages/panel/src/ui/place.ts:103 (usePlace drag)
- scenario: Press the right or middle mouse button on the pill's name or a blank part of the bar and move while it is down. The handler captures that pointer and saves the new panel location on a matching move. A non-primary mouse press should leave the placement alone.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/place.ts
- size: line
- cause: drag start accepts every mouse button
- confidence: sure

## Opening and collapsing the panel overwrites its saved pill location
- where: packages/panel/src/ui/place.ts:94 (usePlace move)
- scenario: On a 1200 px wide viewport, drag a narrow pill to x=900, open its 640 px window, and collapse it without dragging. The window correctly fits at x=560, but collapsing saves x=560 as the pill's new location even though the pill still fits at x=900. Reloading keeps the displaced location too.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/place.ts
- size: function
- cause: mode changes persist the current box's clamped position
- confidence: sure

## The no-history and no-tape notes contradict the held playback rate control
- where: packages/panel/src/ui/Panel.tsx:163 (Notes)
- scenario: Inspect a normally syncing mix created before the panel with no history, hold it, and select ×0.5. The agent sets the hold rate and the clock advances with each host sync, while the note says it only pauses and steps forward. The note should explain that scrubbing is unavailable while continuous held playback remains available.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: line
- cause: history warning describes unrelated clock controls as unavailable
- confidence: sure

## Keyboard focus leaves the panel when it opens or collapses
- where: packages/panel/src/ui/Panel.tsx:104 (Panel)
- scenario: Tab to the pill's open button and activate it with Enter. React removes the focused button when it replaces the pill contents with the window, and no window control takes focus. Activating collapse from the keyboard likewise removes the focused control without returning focus to the pill.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: mode changes remove the active button without managing focus
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts

<!-- done: 7 findings, files read: 5 -->
