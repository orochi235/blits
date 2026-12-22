## Lit groups over one strip lose their visible name at narrow widths
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:154 (MixerDesk)
- scenario: Put a voice in a group by itself, select a stage subject to light the desk, and narrow the panel until the strip uses the 24 px minimum pitch. The 20 px bracket allows three characters by the current estimate. The five-character suffix " 1.00" consumes that entire allowance, so the bracket displays only "1.00". Lighting the desk should keep the group identifiable in the diagram.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Level suffix takes the entire label budget
- confidence: sure

## A read-only desk puts inert buttons in the tab order
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:49 (MixerDesk)
- scenario: Render the exported widget with just its required desk and width props. Tab stops and button announcements appear for every voice and group even though activation has no effect. Pressing Space on one of those stops also prevents the normal page scroll. A read-only diagram should expose its labels without advertising selection or consuming activation keys.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
- size: function
- cause: Button behavior is unconditional despite the optional selection callback
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 2 findings, files read: 6 -->
