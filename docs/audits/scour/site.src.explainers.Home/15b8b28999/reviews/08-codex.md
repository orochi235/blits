## Patch's trails lead the pucks on the return leg
- where: site/src/explainers/Patch.tsx:207 (trailOf)
- scenario: Watch the default Boomerang playback on its way back. The player reverses the transport while each handle's own rate stays positive, so the trail samples lower elapsed phases the puck is moving toward instead of the higher phases it just passed. The trail is synthesized from phase arithmetic instead of reading the played frames.
- evidence: read
- severity: medium
- size: function
- cause: authored samples substitute for played history
- confidence: sure

## The easing cursor disagrees with jump-start at phase zero
- where: site/src/explainers/Patch.tsx:360 (Patch)
- scenario: Choose Steps with Jump set to Start and scrub to the beginning. The easing curve returns 1/count at 0 and its staircase starts there, but the cursor is drawn at (0, 0).
- evidence: read
- severity: low
- size: line
- cause: hard-coded easing endpoints
- confidence: sure

## Patch's plot markers stay at full strength as their pucks settle
- where: site/src/explainers/Patch.tsx:340 (Patch)
- scenario: Switch away from the window while the pucks are above zero. During focus settling, the rails use the scaled pose and move toward zero, while both plot dots resample the unscaled patch value. The dots and pucks then show different values for the same channels at the same playhead positions.
- evidence: read
- severity: low
- size: line
- cause: markers bypass the displayed pose
- confidence: sure

## Toggling Pulse or Wave shifts the Tint timeline without shifting Tint
- where: site/src/explainers/Home.tsx:62 (scene)
- scenario: Let the Home stage play several seconds, then turn Pulse off with Tint still enabled. The control regenerates the timeline with a new preview player whose Tint starts at the logo's phase at the time of the click. The live Tint keeps its original cue, so the color band now predicts different hues at the same scrub positions.
- evidence: read
- severity: medium
- size: function
- cause: live phase read by a scene factory used for previews
- confidence: sure

## Rebuilding the logo mid-run lets a Home edit detach it from the shared clock
- where: site/src/explainers/Home.tsx:68 (scene.attach)
- scenario: Let Home play, change the OS color scheme so the logo joins again on a fresh mix, then scrub to the start and toggle Pulse. The toggle records a weight write before the replacement logo joined. The transport drops mixes that joined on the replaced branch, leaving the current logo detached while the Home stage plays on.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/src/explainers/hues.ts
- size: design
- cause: replacement logo joins on a rewindable branch
- confidence: sure

## A failed logo rebuild leaves Home's clock published after setup aborts
- where: site/src/explainers/hues.ts:54 (shareLogoClock)
- scenario: The sidebar logo is already watching when Home mounts. If its fresh marquee fails to initialize during the watcher notification, the exception leaves the new transport in the module's clock slot. Home's player cleans up its mixes but never received the attachment's close callback, so a later subscriber is handed the abandoned transport.
- evidence: read
- severity: low
- size: function
- cause: clock published before notification can fail
- confidence: likely

## The Role handover starts before the scrubber reaches one second
- where: site/src/explainers/Role.tsx:39 (leaving)
- scenario: Scrub to exactly 1 s. The player first syncs at one frame interval and subtracts that lead from the timeline, but the handover reads the raw mix timestamp. It is already about 16.7 ms into the transition when the timeline reaches the end of the all-A hold.
- evidence: read
- severity: low
- size: function
- cause: handover uses absolute mix time
- confidence: sure

## The Role curve annotation overlaps the halfway label at zero gain
- where: site/src/explainers/Role.tsx:234 (Role)
- scenario: Set Gain each voice writes to 0 and leave the channel on Multiply. The role curve is at the bottom of the plot and the pile-up curve rises above it. The annotation for the role is drawn 20 px below the plot bottom, just 2 px above the halfway label at the same x position.
- evidence: read
- severity: low
- size: line
- cause: curve label placed outside the plot on an axis label
- confidence: sure

## Voice reissues a fade the tape already replayed and cuts off later calls
- where: site/src/explainers/Voice.tsx:83 (scene)
- scenario: Play past the scheduled fade, pause, and use the debugger to change the mix later in the run. Scrub back before the fade and resume forward. The tape replays the fade, but its scene event is also marked for reissuing. Even where the voice is already fading, the handle records the duplicate call and cuts off the later debugger change on the old branch.
- evidence: read
- severity: medium
- size: line
- cause: recorded fade marked as an untaped event
- confidence: sure

## Voice's trace cursor trails the latest sample between frame-grid points
- where: site/src/explainers/Voice.tsx:156 (Voice)
- scenario: Pause the explainer or scrub to a time between sample-grid points. The latest weight in the trace is plotted at the exact sample time, but the vertical cursor uses the earlier grid time in frame.t. The trace extends to the right of the cursor even though it shows only values through the current frame.
- evidence: read
- severity: low
- size: line
- cause: cursor and samples use different timestamps
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Patch.tsx
site/src/explainers/Role.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 10 findings, files read: 5 -->
