## Rewinding the physics demo can leave the Tidy label and the blend target on different timelines
- where: site/src/live/guides/physics.ts:103 (Tidy click handler)
- scenario: Click Tidy, let the blend settle, then seek in the panel to before the click and resume. The seek removes the marker voice and restores historical signal readings for the seek, but the host level still holds 1. Resuming live or cutting a new branch with a gust can drive the boxes toward their tidy spots while the button says Tidy. The command and the target it controls should restore and replay together.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the tape records the marker voice but does not own the host level
- confidence: sure

## The stage controls cover most of the Tidy button's click target
- where: site/src/live/guides/physics.ts:32 (demo setup)
- scenario: Open the physics guide at a normal desktop width and click the center of Tidy. The full-width absolutely positioned stage-controls span starts at 0.45rem with z-index 1 and extends to 0.6rem from the right. It sits over the Tidy button, which starts at 0.75rem from the top and right with no z-index. The span intercepts the click even where it paints nothing. The visible button should receive clicks across its entire target.
- evidence: read
- severity: medium
- fix: site/src/styles/examples.css, site/src/styles/live.css
- size: line
- cause: the stage-controls hit area overlaps the physics control
- confidence: sure

## Losing focus writes over the physics demo's recorded future after a seek
- where: site/src/live/guides/physics.ts:133 (demo frame registration)
- scenario: Record a gust, use the panel to seek back before it, then switch windows. The default focus settle fades the rewound mix's live voices. Those handle writes cut the recorded future instead of preserving the gust for the next forward seek. Registering a rewindable demo with settle disabled preserves the tape on blur.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: default settling writes fades on the rewound tape
- confidence: sure

## Repeated gusts can push boxes over the walls and out of the demo
- where: site/src/live/guides/physics.ts:105 (canvas click handler)
- scenario: After the boxes land, click the canvas several times in quick succession. Each overlapping gust adds 2 N upward and an independent rightward push. On each 0.36 kg square, two gusts already exceed gravity, and a burst of several can send boxes over the 6 m walls. Once past the right wall the floor ends and the boxes can fall offscreen, with Let go returning them to the escaped simulation state even after Tidy. Repeated use should keep the interactive boxes in the scene.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stacking forces in a world with finite walls and no ceiling
- confidence: likely

## A debugger seek leaves the scrubber demo frozen on the old pose while the stage is paused
- where: site/src/live/guides/scrubbing.ts:117 (demo frame registration)
- scenario: Run the guide long enough to record a hop, pause it with the stage Pause button, then seek to the hop in the debug panel. The mix moves but the dots, ghosts and slider stay at their pre-seek positions because the stage stops requesting frames and the guide draws only from its own slider handlers and frames. A debug-panel seek should redraw the paused stage at the sought time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rendering does not subscribe to external seeks
- confidence: sure

## Files read

site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts
<!-- done: 5 findings, files read: 3 -->
