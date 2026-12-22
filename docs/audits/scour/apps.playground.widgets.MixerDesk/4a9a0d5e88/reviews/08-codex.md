## Narrow group brackets hide the group name before fitting the text
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:151 (MixerDesk)
- scenario: Put one voice in a group and select a stage subject so the desk shows weights. In a narrow panel the strip pitch is 24 px, leaving a 20 px bracket and a three-character budget. A level such as 1.00 takes the entire budget, so the bracket displays only 1.00 even though FittedText could fit an abbreviated name alongside it. Adjacent single-voice groups at the same weight become visually indistinguishable by label.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: function
- cause: the numeric suffix consumes the entire label budget before fitting
- confidence: sure

## Bus names are cut short with no way to recover the full label
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:96 (MixerDesk)
- scenario: Render a bus labeled “brightness” or two buses named “position X” and “position Y” using the public Desk input. The latter two both display “positio…” and neither has a full label in a tooltip or accessible name, so users cannot tell which channel a strip taps. Strip names, group names, rules, and values preserve their full text in titles when shortened.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: line
- cause: clipping discards the only rendered copy of the bus name
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 2 findings, files read: 6 -->
