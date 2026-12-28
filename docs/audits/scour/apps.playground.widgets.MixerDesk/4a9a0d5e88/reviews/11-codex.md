## Adjacent live weight readouts can overlap on a crowded desk

- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:240 (MixerDesk)
- scenario: On a narrow desk with enough voices to reach the 24 px minimum pitch, set two adjacent voice weights to 100 in the playground weight field and pick a stage subject. The numeric field permits that weight and the desk prints both as `100.00`. The readouts are centered just 24 px apart with no width constraint, so the glyphs can run into each other. Each weight should fit its own strip.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: line
- cause: meter readouts lack the width fitting applied to other desk labels
- confidence: likely

## Desk buttons omit the fault status shown on voices and groups

- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)
- scenario: In the Lit story, tab to the faulted voice `broken` with a screen reader. Its button is named `voice broken`, just as it would be if the voice were named `broken` and working. The danger styling and dashed line shown to sighted users are the only indicators of the fault. Group buttons have the same omission at line 167. The accessible button text or description should convey the fault status.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: line
- cause: fault state only affects paint attributes
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 2 findings, files read: 6 -->
