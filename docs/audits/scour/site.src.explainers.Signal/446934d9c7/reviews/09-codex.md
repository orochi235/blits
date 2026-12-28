## The Signal trace stays bright while its output lamps settle to zero
- where: site/src/explainers/Signal.tsx:35 (Signal)
- scenario: Switch tabs while Signal is playing, with its gate on and the latest browser sample between 60 Hz grid ticks. Player.keep records the sample at the actual read time, while frame.t is the earlier grid time. The equality test misses the latest sample, so the gate trace stays at 1 as its lamp settles to 0. The chart also clips that latest sample beyond the right edge because it uses the same grid time for “now.” The chart should end at the latest sample, with its output endpoint settling alongside the lamp.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: uses quantized frame time for a timestamped trace
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx
site/src/explainers/signal/scene.ts

<!-- done: 1 findings, files read: 4 -->
