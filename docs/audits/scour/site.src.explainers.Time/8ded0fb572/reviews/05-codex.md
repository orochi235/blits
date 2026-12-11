## Patch's function markers leave their curves during the focus fade
- where: site/src/explainers/Patch.tsx:342 (Patch)
- scenario: Let either puck reach a nonzero value and switch focus while the explainer plays. The kit fades the displayed pose toward rest at a fixed phase, so the marker moves vertically away from its function even though the function's value at that phase has not changed. The puck and lamp should show the faded result, and the function plot should mark the value of the function it draws.
- evidence: read
- severity: low
- fix:
- size: line
- cause: settled pose used as raw patch sample
- confidence: sure

## State's trace has negative height on a 272 px viewport
- where: site/src/explainers/State.tsx:218 (State)
- scenario: Open the State page in a 272 px split view. With the mobile page padding the canvas is 240 px wide and 216 px high. The rails reserve 96 px, the number line reserves another 82 px, and the trace computes a height of -6 px. Its shaded window and playhead extend upward from the baseline and its value axis is inverted. The trace needs positive drawing space after both upper sections.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed panel minimums exceed canvas height
- confidence: sure

## The explainers drive playback from a separate clock before syncing blits
- where: site/src/explainers/Time.tsx:152 (CatchUp); site/src/explainers/State.tsx:177 (State); site/src/explainers/Patch.tsx:288 (Patch)
- scenario: Play any of these explainers with the debug panel open. The animation callback sends wall timestamps to Playhead, which integrates its own time and picks a frame index. Player increments a second, synthetic wall timestamp in fixed steps and feeds it to the mix. The repository requires every normal demo frame to sync blits directly and to read the playhead from blits. For example, when the panel slows the mix enough that a synthetic step stays in the prior frame bucket, Player maps back to the prior frame and Playhead corrects its independent playhead after the fact.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independent host-side playback time
- confidence: sure

## Catch-up draws an inverted trace in a narrow split view
- where: site/src/explainers/Time.tsx:196 (CatchUp)
- scenario: Open Time at a 272 px viewport. With the mobile page padding the 240 px canvas has 216 px of height. The dial stage takes 78 px and the three-row number line takes at least 100 px, leaving a trace height of -6 px after the 44 px trace reservation. The shaded gap extends upward and rising counts are plotted downward. The upper sections and trace need to fit the same canvas.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed panel minimums exceed canvas height
- confidence: sure

## Hide-tab comparison puts the two runs on separate debug clocks
- where: site/src/explainers/Time.tsx:352 (HideTab)
- scenario: Use the debug panel to pause or seek the mix named “with rebase()”. The twin is built as an independent Player, and only the main player supplies wake/move callbacks for the stage. A twin-only seek while the stage is paused does not redraw it, and on later renders the draw effect continually requests the main player's time from the twin. The comparison needs the shared transport required by CLAUDE.md so a panel operation controls both as one comparison.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: independently controlled twin transport
- confidence: sure

## Hide-at-zero says there are no frames on the frame that initializes both runs
- where: site/src/explainers/Time.tsx:370 (HideTab)
- scenario: Set “Hide the tab at” to 0 ms and scrub to the start. The scene explicitly syncs and probes frame zero to initialize the comparison, so both frames report hidden false. The stage instead recomputes the flag from the time range and prints “Hidden: no frames” beside the initialized sweep. Its status should reflect the actual frame, as the timeline's status does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: draw recomputes hidden status independently of syncing
- confidence: sure

## The longest hide can cut off the rebased sweep before it finishes
- where: site/src/explainers/Time.tsx:238 (hideDuration)
- scenario: Set hide at 3500 ms and hidden for 4000 ms, then play once or scrub to the end. The rebased run holds at the last visible frame, about 3483.33 ms, on the return frame at 7500 ms. At the offered endpoint of 8000 ms it has advanced to only 3983.33 ms of the 4000 ms sweep. The promised finish is unreachable. The run duration needs to allow for the whole skipped interval between synced frames.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: duration omits the skipped frame interval
- confidence: sure

## Files read

site/src/explainers/Patch.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 7 findings, files read: 3 -->
