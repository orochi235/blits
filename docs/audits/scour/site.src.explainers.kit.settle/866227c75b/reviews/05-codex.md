## The same Multiply handover fades differently depending on which lamp shows it
- where: site/src/explainers/kit/settle.ts:174 (settled)
- scenario: Run the Role explainer with Multiply and the default gain of 0.06. Blur halfway through the handover. At a settle weight of 0.5 the two independent voices have settled factors of 0.765 each. With Same role off the independent lamp is the ledger subject and shows their product, 0.585225. With Same role on the identical independent handover is the comparison subject and shows 0.64045, because it scales the already folded 0.2809 toward 1. The Same role toggle swaps which subject runs each handover, so the independent handover should settle the same way in both positions.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: per-voice factors available only for the ledger subject
- confidence: sure

## Matching products can make a same-role handover settle as independent voices
- where: site/src/explainers/kit/settle.ts:187 (settled)
- scenario: Use the same-role setup in settle.test.ts with two full-weight voices that each write zero gain, a valid mute value for mul(). The role folds to zero and each solo is zero. The product test sees 0 × 0 = 0 and replaces the role's halfway settled gain of 0.5 with 0.25. The role should settle the single value it folded to.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: numeric equality used to infer how voices folded
- confidence: sure

## The demo shortcut steals Space from debug panel buttons
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Open a page with a visible explainer and the debug panel. Tab to the panel's Hold the clock button and press Space. The panel mounts its buttons in a shadow root, so the window listener sees the panel host as the event target. The host does not match the control selector. The handler prevents the button's keyboard activation and toggles the visible demo instead.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: key target retargeted at the shadow boundary
- confidence: sure

## Files read

site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 3 findings, files read: 3 -->
