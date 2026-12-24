## Reversing or seeking a live arc back can leave its earlier parts silent
- where: src/engine/marks/arcs.ts:194 (settleArcs)
- scenario: On a mix without history, play a 100 ms enter and a 300 ms active part to local time 150. Set the arc handle's rate to -1 and let it return to local time 75, or seek the handle directly to 75. Enter has full segment weight there, but the engine retired it at 100 and active has zero weight at 75. The live arc should show enter at the position reached by either control.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: irrevocable part retirement before the owning arc ends
- confidence: sure

## Reversing a clock hides named marks it already crossed
- where: src/engine/marks/marks.ts:238 (insideOf)
- scenario: Enable history, cue a 500 ms voice with a named mark at 50, sync to 100, and query the mark. Set the handle rate to -1 and query the same historical range immediately, before any additional clock advance. The direction guard removes the mark at 50 even though the voice crossed it forward and the historical crossing has not changed.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: current direction filters marks before historical crossing lookup
- confidence: sure

## A coarse sync can retire a fading reversed arc at the wrong boundary
- where: src/engine/marks/arcs.ts:227 (retireArc)
- scenario: With history enabled, play a 300 ms active-only arc to time 100, reverse its rate to -1, and fade it over 200 ms. Its predicted end is 200, when it returns to local zero. Syncing at 210 lets settleArcs retire it at 200 as played. Syncing directly to 310 completes the fade first and calls retireArc, which only checks the forward endpoint and retires it at 300 as unplayed. The end and played result should agree across the two frame cadences.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: fade retirement considers only the forward completion boundary
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 3 findings, files read: 3 -->
