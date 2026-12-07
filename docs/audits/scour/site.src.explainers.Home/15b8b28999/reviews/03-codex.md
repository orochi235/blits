## Turning Pulse or Wave off restarts the other voices from a new cue
- where: site/src/explainers/Home.tsx:51 (scene)
- scenario: Let Pulse and Wave run, then turn Pulse off in the ledger. The config change constructs a new Player, cues Wave again, and replays from zero to the displayed time. The old Wave handle, including a rate or seek applied to it in the debug panel, is lost despite the caption saying the other voices carry on.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: toggles rebuild all voices instead of controlling individual handles
- confidence: sure

## Changing any Home toggle while Tint stays on disconnects the logo
- where: site/src/explainers/Home.tsx:77 (scene.attach)
- scenario: With Tint on, turn off Pulse or Wave. The new Player sets the logo's steering callback during render, then React runs the old Player's effect cleanup. That cleanup clears the newly installed callback, so the logo runs independently when the swatches are scrubbed.
- evidence: read
- severity: medium
- fix: site/src/explainers/hues.ts, site/src/explainers/kit/Explainer.tsx
- size: function
- cause: unconditional cleanup clears a newer registration
- confidence: sure

## Home resamples the logo phase when an unrelated voice changes
- where: site/src/explainers/Home.tsx:66 (scene)
- scenario: At a nonzero timeline position during a hue sweep, toggle Pulse with Tint still on. The new Tint starts from the logo's current hue phase and the replacement Player then replays to the existing timeline position, adding that time again. Tint can jump to another hue when only Pulse was changed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current logo phase used as a fresh run's time-zero offset
- confidence: sure

## Home drives the logo on a separate clock by seeking it every frame
- where: site/src/explainers/Home.tsx:76 (scene.attach)
- scenario: Start Home with Tint enabled. The swatch mix supplies a position to the separately clocked logo mix, whose frame callback seeks its hue voice before drawing. CLAUDE.md requires several mixes in one demo to share a transport and limits the frame loop to sync, probe and draw.
- evidence: read
- severity: medium
- fix: site/src/explainers/hues.ts, site/src/explainers/kit/player.ts, site/src/live/logo.ts
- size: design
- cause: cross-mix frame-by-frame seeking instead of shared transport
- confidence: sure

## Mix target pips overlap adjacent lamps on a phone
- where: site/src/explainers/Mix.tsx:239 (Mix draw)
- scenario: At a 320px stage width the columns are 24px apart. Five pip slots span 28px before their radii, so the last slot of lamp 7 overlaps the first slots around lamp 8. A viewer cannot reliably tell which lamp a pip belongs to.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed pip spacing in responsive columns
- confidence: sure

## Role builds unnamed mixes during drawing
- where: site/src/explainers/Role.tsx:46 (curve)
- scenario: Open Role or change Gain. The first draw constructs 102 mixes without names to produce the two curves. CLAUDE.md requires naming every mix and keeping mix creation out of the frame loop.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unnamed comparison mixers created lazily inside draw
- confidence: sure

## Role labels distinct gains as the same
- where: site/src/explainers/Role.tsx:200 (Role draw)
- scenario: Select mul with gain 0.80. At halfway one role gives 0.80 and independent voices give 0.81, which the lamps print as different numbers. The graph labels them “the same either way” because their separation is under 14px.
- evidence: read
- severity: low
- fix:
- size: function
- cause: screen-space label collision test used as numeric equality
- confidence: sure

## Role's weight labels overlap and clip at mobile widths
- where: site/src/explainers/Role.tsx:124 (Role draw)
- scenario: At 320px wide, the A and B weights are centered at about 29px and 77px. Each 11-character label in the 12px mono font is about 79px wide. The first label extends past the left canvas edge and the two weights print over each other.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed-width labels in proportional columns
- confidence: sure

## Role shows the comparison gain at a different handover weight
- where: site/src/explainers/Role.tsx:106 (Role draw)
- scenario: Choose max and gain 1 with Same role enabled. At a displayed handover share of approximately 0.4917 the independent voices would fold to approximately 0.5083, but the comparison lamp reports 0.500 and the hollow dot appears below the comparison curve. The lookup rounds the share to the nearest 0.02 sample while the dot still uses the live share for its horizontal coordinate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nearest-sample lookup at a continuous plot coordinate
- confidence: sure

## Signal's gate guides and traces use different vertical scales
- where: site/src/explainers/Signal.tsx:76 (Signal draw)
- scenario: Set Gate on at to 0.9 and use Steps. The 0.9 input plateau and the 0.9 guide should align, but the trace uses a range of -0.05 to 1.05 while the guide uses 0 to 1. The trace appears below the line even though the gate turns on.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inconsistent value-to-pixel transforms
- confidence: sure

## Signal's lamp readouts are cut off on narrow screens
- where: site/src/explainers/Signal.tsx:119 (Signal draw)
- scenario: At a 280px canvas width, the lamp names and values start around x=254 and have about 26px available. The Slewed and Gated labels and their five-character numeric values extend past the canvas, hiding the names and values a reader needs to identify the lamps.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed inset and label spacing in a proportional sidebar
- confidence: sure

## Voice and Mix start timed fades before the displayed event time
- where: site/src/explainers/Voice.tsx:77 (scene)
- scenario: Set Voice's Fade out at to 1000ms with a nonzero Fade out. The player dispatches the event before syncing the 1000ms frame, so fade() timestamps the ramp on the previous frame. At the dashed marker the envelope has already fallen. Mix likewise calls mute() before syncing the frame for Mute at.
- evidence: read
- severity: low
- fix: site/src/explainers/Mix.tsx, site/src/explainers/kit/player.ts
- size: function
- cause: immediate fade calls dispatched against the previous clock sample
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Mix.tsx
site/src/explainers/Role.tsx
site/src/explainers/Signal.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 12 findings, files read: 6 -->
