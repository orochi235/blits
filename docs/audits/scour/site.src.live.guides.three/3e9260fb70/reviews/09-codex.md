## Tabbing away changes the breathing switch to “Breathe” while breathing is still enabled
- where: site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)
- scenario: Leave breathing enabled and switch to another window or tab → the focus-settle code fades the breathing voice, and the next draw treats that temporary fade as a user stop and unmounts Breathe. Refocusing automatically raises the same voice, so the switch changes back without a click. The switch should reflect whether breathing is enabled through a temporary focus settle.
- evidence: read
- severity: low
- fix:
- size: design
- cause: user intent inferred from temporary voice state
- confidence: sure

## A card can regain its hover lift after the pointer has left during a focus pause
- where: site/src/live/guides/react-stage.tsx:196 (Card)
- scenario: Hover a card and switch windows, then move the pointer off the card before returning → the focus-settle code fades the hover voice. A pointer leave during that fade skips the voice because it is already fading. On focus, the loop raises the saved voice without checking the hit area, so the card stays raised with the pointer elsewhere until another input reconciles it.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts, site/src/live/settle.ts
- size: design
- cause: focus restore ignores pointer departure
- confidence: sure

## Data loaded truncates the slider while the debug panel preserves the recorded future
- where: site/src/live/guides/in-order.ts:139 (onLoad)
- scenario: Let the guide run, pause with the debug panel, and seek backward before Data loaded while recorded frames remain ahead. Click Data loaded. The debugger suppresses recording calls behind the tape, but the demo unconditionally resets the slider maximum to the rewound time as if the announcement had branched the tape. The old future remains available to the panel and the announcement can disappear on another seek. The slider and announcement should agree with the history that the mix actually kept.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional branch assumption during debugger hold
- confidence: sure

## Leaving the canvas fails to fade a restored glow that moving off the mesh would fade
- where: site/src/live/guides/three.ts:170 (leave)
- scenario: Light a mesh, pause the guide, and seek back into the glow with calls still recorded ahead. Move directly from the mesh out of the canvas without an intermediate move inside it. Pointer leave clears the cursor but refuses to edit the glow while there is a future. A pointer move to empty space inside the canvas would fade it immediately under the same conditions. On resuming after the exit, the mesh can keep following the old recorded hover despite the new pointer input.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointer exit uses the passive replay guard
- confidence: sure

## Painting the Three scene can write new hover animations to the score
- where: site/src/live/guides/three.ts:250 (redraw callback)
- scenario: Rest the pointer beside a bobbing mesh and let the mesh move into the pointer. The frame's redraw calls hover, which cues, rises, or fades voices as a side effect of painting. A resize redraw can do the same while the demo is held. CLAUDE.md requires the frame loop to sync, probe, and draw only, so rendering should not issue score edits.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: score writes in the paint callback
- confidence: sure

## Files read
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 5 findings, files read: 7 -->
