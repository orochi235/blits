## Editing one channel's key easing also changes sibling channels
- where: apps/playground/src/blits/keys.ts:57 (stopsOf)
- scenario: At the same time, key turn and scale. Change only the turn key to ease-in in the timeline and leave the scale key at its default. The save merges both into a single stop with ease-in, so scale eases in too. When both tracks carry distinct explicit eases, whichever track is processed last supplies the ease for both.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: per-track easing collapsed into shared stop
- confidence: sure

## Moving a key silently drops its step easing
- where: apps/playground/src/blits/keys.ts:63 (stopsOf)
- scenario: Import a scale key with a four-step ease at phase 0.5 and drag it to phase 0.6 in the timeline. The track adapter leaves its unsupported ease out, and save only looks for the previous ease at the new phase. Playback now uses the inherited curve instead of retaining the step ease on the moved key.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/easing.ts
- size: function
- cause: unsupported easing recovered by timestamp
- confidence: sure

## Score sampling can skip the actual end of a fractional final frame
- where: apps/playground/src/blits/course.ts:53 (frames)
- scenario: Use a composition length just above a whole frame boundary, such as 1000.000000001 ms, with a cue at that exact end. The epsilon in the frame count rounds the last frame down to the 1000 ms frame and the sampler never syncs to the composition end, so its last point misses the cue.
- evidence: read
- severity: low
- size: line
- cause: tolerance rounds down a real partial frame
- confidence: sure

## Out-of-range RGB key values are silently converted to unrelated colors
- where: apps/playground/src/blits/spec.ts:202 (patchOf)
- scenario: Import a color key with delta.color of -1 or 16711680.5. The loader accepts either finite number, and mixedStop sends it to the bitwise RGB conversion, producing white or red respectively. The same inputs are flagged as invalid in function patches, and keys should refuse them instead of changing their meaning.
- evidence: read
- severity: low
- size: function
- cause: key conversion bypasses authored RGB validation
- confidence: sure

## A named easing selected in the editor makes a saved composition fail to reload
- where: apps/playground/src/blits/easing.ts:36 (toBlits)
- scenario: Select easeOutBounce for a key, then export and reimport the composition or reload a persisted copy. The editor writes the string and playback accepts it, but the version 1 loader only recognizes linear and the four CSS strings. It rejects the whole composition instead of restoring the animation that was just edited.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: named easing sets differ across editor and loader
- confidence: sure

## The key graph omits patch and channel easing
- where: apps/playground/src/blits/keys.ts:34 (tracksOf)
- scenario: Give a scale patch an ease-in fallback, or give scale an ease-in channel override, and leave its destination key without its own curve. Playback applies ease-in while the graph receives no easing and draws a straight ramp. When this track is edited the inherited curve should remain inherited.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: timeline conversion only reads per-stop easing
- confidence: sure

## Timeline interpolation ignores the composition's color and turn rules
- where: apps/playground/src/blits/keys.ts:7 (interpolateOf)
- scenario: Set color type to color and key two saturated hues. The timeline's midpoint sample takes the short hue arc through mixHex while the mix interpolates straight across OKLab. Similarly, a turn channel folded as angle takes the short path from 350 to 10 degrees in playback while the timeline takes the numeric path through 180.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: timeline interpolation is hardcoded by channel name
- confidence: sure

## Solo blend weights disagree when members have different pass lengths
- where: apps/playground/src/blits/cueBlend.ts:38 (cueBlend)
- scenario: Blend a 300 ms looping turn patch and a 1000 ms looping scale patch using a signal that returns 0 on setting.pass 0 and 1 on later passes. At 500 ms the full blend reads the signal once for a subject and must give one member full share. The short member's solo reads pass 1 and gives itself zero, while the long member's solo reads pass 0 and also gives itself zero. Both solo traces can be flat even though a full-share member is moving.
- evidence: read
- severity: medium
- size: design
- cause: each solo lets its selected member supply the blend signal setting
- confidence: sure

## Score channel traces use sparse probe gaps instead of playback frame gaps
- where: apps/playground/src/blits/course.ts:125 (tracing)
- scenario: In a ten-second score, use a function patch that returns setting.dt as glow. Live playback pulls the solo each frame and its gap is about 17 ms at 60 Hz. The course syncs every frame but probes only at plotted samples, so most gaps are 33 or 50 ms and the graph can show apparent changes in a steady value. A late-start voice with fresh catch-up can also initialize on a later frame in the graph.
- evidence: read
- severity: medium
- size: function
- cause: unsampled frames advance clock without reading solos
- confidence: sure

## Vector glide bounds have no usable authored form
- where: apps/playground/src/blits/spec.ts:287 (patchOf)
- scenario: Author an offset glide with from [0, 0] and bounds supplied as the expression () => [[-10, -10], [10, 10]]. Blits supports per-subject bounds, but the playground compiler rejects this expression as taking a number. A nested literal pair also fails the playground's flat numeric-array import format, so the vector-bound check cannot be used from a saved composition.
- evidence: read
- severity: low
- size: function
- cause: bounds excluded from per-subject expression handling
- confidence: sure

## A timeline edit collapses stacked keys at the same time
- where: apps/playground/src/blits/keys.ts:53 (stopsOf)
- scenario: Import a scale patch with values 1 at phase 0, 2 and 4 at phase 0.5 in that order, and 5 at phase 1. Playback approaches 2 from the left and leaves 4 on the right, making a jump. Edit any other key. Rebuilding by timestamp overwrites the first value at phase 0.5, so playback now approaches 4 and the jump is lost.
- evidence: read
- severity: medium
- size: function
- cause: same-channel keys overwrite at equal phases
- confidence: sure

## Motion option typos silently select the library defaults
- where: apps/playground/src/blits/spec.ts:286 (patchOf)
- scenario: Import a spring with opts.to set correctly and opts.stifness set to 300. The loader accepts the numeric option and the compiler passes it through with no error. The spring reads stiffness, so it uses 170 and gives a different motion from the one the author configured.
- evidence: read
- severity: low
- size: function
- cause: options validated by value shape without checking names
- confidence: sure

## Timeline insertion seeds a delayed channel from the wrong point in its motion
- where: apps/playground/src/blits/keys.ts:35 (tracksOf)
- scenario: Make a 1000 ms scale patch going from 1 to 2 with a 400 ms channel delay. Insert a key at playhead 200 ms. The timeline samples the undelayed track and seeds the key at 1.2 even though the mix is still holding 1. The timeline's positions and seed values should account for the delay applied by the mix.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: key timestamps ignore channel delay
- confidence: sure

## A missing return in a weight expression escapes fault reporting
- where: apps/playground/src/blits/spec.ts:85 (specOf)
- scenario: Enter (s) => { if (s.col === 0) return 1; } as a weight. On every other column the expression successfully returns undefined, so the exception fallback never runs and no field fault is recorded. Blits' weight arithmetic yields NaN for those subjects, which also poisons the maximum used by the score's weight track. The invalid return should register a fault and use the zero fallback.
- evidence: read
- severity: medium
- size: function
- cause: weight result bypasses expression return validation
- confidence: sure

## Files read
apps/playground/src/blits/course.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/spec.ts

<!-- done: 14 findings, files read: 7 -->
