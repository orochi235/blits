## Number-rule selections accumulate indefinitely while the sweep is paused
- where: site/src/live/examples/number-rules.ts:337 (choose)
- scenario: Pause the sweep and repeatedly select rules, including the already pressed rule → each click creates another mix over all 16,128 large cells. Replaced picks have the same transport timestamp and remain retained by previewPicks because the horizon cannot advance while paused, even though a seek by transport time cannot select those intermediate picks. Repeated selections should keep only the mixes reachable from history.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts
- size: function
- cause: each click allocates a mix and same-timestamp replacements are retained by time-based eviction
- confidence: sure

## Full white-balance correction can leave the gray card tinted at full cast
- where: site/src/live/examples/white-balance.ts:182 (readouts)
- scenario: Keep Cast weight at 1 and set Correction weight to 1 while the light drifts through a blue component near sRGB byte 110 → the cast maps gray byte 128 to roughly 51.45 and stores it as 51 before dividing, which restores blue to about 127 while red can still round to 128. The corrected card and readout should return neutral gray under the full light. The CPU drawing repeats the same intermediate conversion and the GPU drawing uses layStack, which rounds its input before dividing.
- evidence: read
- severity: low
- fix: site/src/live/gpu-grid.ts
- size: function
- cause: 8-bit quantization between the cast and its inverse
- confidence: sure

## Switching loops during focus recovery can drop the outgoing loop
- where: site/src/live/examples/crossfade.ts:85 (click handler)
- scenario: Return to the page and immediately switch from wave to pulse while the focus gain is still near 0 → handoff samples weightOf after the mix gain has already been applied. Below 1/256 it discards the still-playing wave and cues pulse without its fade-in. Above the threshold it re-cues the wave with the gain-scaled weight as its base, applying gain a second time. The outgoing loop should retain its pre-switch contribution under the same gain and crossfade as focus returns. The retheme brand and mute handlers use the same handoff.
- evidence: read
- severity: medium
- fix: site/src/live/handoff.ts
- size: function
- cause: handoff treats a gain-scaled contribution as the new base weight
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 3 findings, files read: 4 -->
