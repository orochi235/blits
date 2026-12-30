## The pose counter counts a debugger seek on the next sync
- where: site/src/live/guides/frame-loop-grid.ts:117 (count)
- scenario: At normal speed, pause the raw lane's transport in the debug panel and seek to a different sweep pose. The seek repaint draws the new position without updating `l.shown`. The next RAF sync leaves the held transport stationary, but `count` sees the seek's already drawn position as a change and adds one to the playback count. The raw and gridded lanes should only count pose changes produced by playback.
- evidence: read
- severity: low
- size: function
- cause: Comparison baseline ignores paint-only changes
- confidence: sure

## Fault buttons make changes that a held debugger cannot replay
- where: site/src/live/guides/patch-library.ts:186 (fault button handler)
- scenario: Toggle a fault, open a debugger hold, and seek back before the toggle. Click another fault while the recorded toggle is still ahead. The handler fades and cues flickers and updates the check result, but the debugger mutes tape writes there. Another seek rebuilds the state without the accepted toggle. The fault buttons should prevent this unrecorded edit, as the debugging demo does for Hop and idle.
- evidence: read
- severity: medium
- size: function
- cause: Missing guard against edits while held behind recorded calls
- confidence: sure

## Tidy and gust controls work while their actions cannot be recorded
- where: site/src/live/guides/physics.ts:118 (Tidy and gust handlers)
- scenario: In the debug panel, hold the world and seek to before a recorded Tidy. Press Tidy or send a gust by mouse or keyboard. The demo accepts the input, but the held transport suppresses recording because the original calls are still ahead. Another seek discards the new moves, weights, or gust voices, even though the guide says the tape records the controls. The controls should guard this held state.
- evidence: read
- severity: medium
- size: function
- cause: Missing guard against edits while held behind recorded calls
- confidence: sure

## A fetch can run without a replayable reply while the debugger is rewound
- where: site/src/live/guides/status-lights.ts:129 (Fetch button handler)
- scenario: Let the initial fetches finish, then hold the mix in the debug panel and seek to before a recorded reply. Click Fetch builds. The live QueryClient starts work, but the debugger mutes recording of its new reply and status voices while calls are still ahead. Seeking again loses those voices even though a real fetch was accepted and must now be settled or canceled. The demo should prevent starting a fetch in this held state.
- evidence: read
- severity: medium
- size: function
- cause: Live query action starts while tape writes are muted
- confidence: sure

## Releasing Space over the physics canvas can send an unpressed gust
- where: site/src/live/guides/physics.ts:132 (canvas keyup handler)
- scenario: With focus on the preceding focusable control, hold Space, Tab to the canvas, and release Space. The canvas gets the keyup and sends a gust even though the Space press belonged to the preceding control. It should activate only after a Space press on the canvas that still owns the press when it is released.
- evidence: read
- severity: low
- size: function
- cause: Space release is not paired with a canvas press
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 5 findings, files read: 6 -->
