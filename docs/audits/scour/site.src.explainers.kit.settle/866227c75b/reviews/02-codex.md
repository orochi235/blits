## Settling changes the fold of same-role factors that happen to match the solo product
- where: site/src/explainers/kit/settle.ts:187 (settled)
- scenario: Two full-weight voices in the same role both write 0 to a mul channel on the ledger subject. The role folds to 0, and the two solos also multiply to 0. At half settle the equality test treats the role as independent factors and displays 0.25. The role's folded 0 should settle toward 1 to give 0.5.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: numeric equality used to infer fold provenance
- confidence: sure

## The demo shortcut blocks Space on debug-panel buttons
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Open a demo with the debug panel, tab to a transport button in the panel, and press Space while a demo is visible. The key reaches window with the panel's shadow host as its target. The host matches none of the control selectors, so the handler cancels native button activation and toggles the demo. Space should activate the focused button.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: keyboard target retargeting across the panel's shadow root
- confidence: sure

## Releasing one Space subscription also removes another for the same demo
- where: site/src/explainers/kit/space.ts:48 (onSpace)
- scenario: Two owners register the same Toggleable object through onSpace, then one calls its returned cleanup. The Set deletes the demo and can detach the window listener even though the second subscription is active. Space should still toggle the second owner's demo. Calling an old cleanup after re-registering the same object similarly removes the new subscription.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subscriptions share one Set entry by demo identity
- confidence: sure

## Files read
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 3 findings, files read: 3 -->
