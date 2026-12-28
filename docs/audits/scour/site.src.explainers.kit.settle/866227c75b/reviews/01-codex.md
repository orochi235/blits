## Role’s multiplied handover settles differently depending on which subject the ledger displays
- where: site/src/explainers/kit/settle.ts:174 (settled)
- scenario: In the Role explainer, select Multiply and use gain 0.06. Blur halfway through the handover. The lamp without a role starts at 0.2809 (two 0.53 factors). With Same role off, that lamp is the ledger subject and shows 0.585225 at half settle, the product of two 0.765 factors. With Same role on, the identical handover is on the comparison subject and shows 0.64045 at half settle, the scaled product. Choosing which handover the ledger displays should not change how either handover settles.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: only the ledger subject has factors available for settling
- confidence: sure

## Equal played values make settling mistake a role for independent multipliers
- where: site/src/explainers/kit/settle.ts:187 (settled)
- scenario: Use the shared handover role from settle.test.ts with two fully weighted voices that both write gain 0, a normal gain and weight supported by the Role and Channel controls. The role folds to 0 and the two isolated gains are both 0. Their played product happens to match the role's played value. At half settle the role should fade its single folded gain to 0.5. The equality check instead multiplies the two settled solo gains and shows 0.25.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: numeric equality stands in for the actual fold structure
- confidence: sure

## Space pauses a demo while focus is in the scrollable search results
- where: site/src/explainers/kit/space.ts:26 (onKey)
- scenario: On a built site page with a visible demo, run a search with enough results to overflow the fixed results pane, click the pane's background or scrollbar to focus its tabindex="-1" region, and press Space. The region does not match OWNS_SPACE, so the demo toggles and preventDefault blocks scrolling the focused results.
- evidence: read
- severity: low
- size: line
- cause: shortcut ignores focused scrollable regions
- confidence: likely

## Files read

site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 3 findings, files read: 3 -->
