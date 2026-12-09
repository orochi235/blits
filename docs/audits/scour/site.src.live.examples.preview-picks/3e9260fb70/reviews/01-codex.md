## Sequence leaves its lanes and slider mounted after teardown
- where: site/src/live/examples/sequence.ts:77 (demo setup)
- scenario: Mount sequence into a root, call its returned stop function, then mount it again into the same root. The original lanes and slider remain there, with the old slider inert, alongside the new controls.
- evidence: read
- severity: low
- size: line
- cause: appended DOM has no registered cleanup
- confidence: sure

## A discarded future pick shadows the preview that actually played
- where: site/src/live/examples/preview-picks.ts:18 (follow), site/src/live/examples/preview-picks.ts:28 (keep)
- scenario: Pick B while A is playing, rewind with the debug panel to before B, and use the sweep slider there. Its voice seek forks the tape, so B no longer plays. Resume past B's former time, pick C, then rewind to between the old B time and C. The higher sequence for C left B in the list. Follow finds B, whose voices are parked, and leaves C selected instead of restoring A. The stale B entry can also cause horizon pruning to discard A while A's frames are still reachable.
- evidence: read
- severity: medium
- size: design
- cause: pick history is pruned by increasing clock sequence and time without tracking tape branches
- confidence: sure

## Changing thumbnails while paused retains every historical preview indefinitely
- where: site/src/live/examples/preview-picks.ts:17 (follow)
- scenario: Pause either picker and select thumbnails repeatedly, allowing a frame between clicks. The transport assigns new frame sequences while mix time stays fixed. Its frame history ages out held frames by host time, but kept never drops their picks because the horizon in mix time has not moved past them. Each pick keeps a whole preview mix reachable for as long as playback stays paused.
- evidence: read
- severity: medium
- size: design
- cause: pruning only uses the mix-time horizon
- confidence: sure

## Rewinding to an older pick restores a preview that the panel no longer lists
- where: site/src/live/examples/blend-modes.ts:344 (start), site/src/live/examples/number-rules.ts:340 (start)
- scenario: Pick a different thumbnail, then rewind with the panel to when the previous thumbnail was active. Both demos closed that earlier mix when switching away. Its voices can be restored by the transport and drawn again, but the picker only swaps the draw source and never restores the mix's debug registration. The visible large preview consequently disappears from the panel as soon as a historical pick is restored.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: preview replacement closes the debug registration of a rewindable mix
- confidence: sure

## Color dodge can show different crossings without the ordered label
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Choose colorDodge and let the disc cross the partly covered inner edges of the orange bands on the brighter half of the ramp. Where orange's red dodge clips to 1, dodging with blue before compositing that orange edge gives a different red from dodging afterward. The caption omits the ordered label even though the two crossings differ.
- evidence: read
- severity: low
- size: line
- cause: the caption's order table omits clipping before partial coverage
- confidence: likely

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/sequence.ts
<!-- done: 5 findings, files read: 4 -->
