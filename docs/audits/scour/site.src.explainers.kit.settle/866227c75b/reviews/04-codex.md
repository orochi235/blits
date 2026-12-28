## An equal solo product can make a role settle as independent voices
- where: site/src/explainers/kit/settle.ts:187 (settled)
- scenario: Use the supported mul() ledger setup from settle.test.ts with two full-weight members of one role producing 0.75 and 1.5. Their role averages to 1.125, which is also the product of the two solo readings. Halfway to rest, settled treats that coincidence as proof of independent folding and displays 1.09375 (0.875 × 1.25). The role's folded value should settle to 1.0625.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: numerical equality used to infer fold structure
- confidence: sure

## The Role comparison lamp settles its product differently from the ledger lamp
- where: site/src/explainers/kit/settle.ts:174 (settled)
- scenario: In Role.tsx, keep the default Same role setting and gain 0.06, then blur at the midpoint. The independent comparison lamp has two factors of 0.53. At half settle it displays 0.64045 from scaling their product, although settling the two factors to 0.765 and folding them gives 0.585225. Switching which subject is the ledger subject changes the settling rule for the independent handover.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: factor data available only for the ledger subject
- confidence: sure

## The settle mix exposes a tween while the view performs the actual channel fade
- where: site/src/explainers/kit/settle.ts:162 (settled)
- scenario: Blur the Home explainer while Pulse, Wave and Tint are playing. The settle mix animates a synthetic shown channel, and each displayed frame scales the held gain, lift and ink outside any mix. CLAUDE.md requires demo fades and folding to run through blits voices, weights and roles, so the displayed fade should be probeable from the mix that performs it.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: channel animation implemented as a per-frame view transform
- confidence: sure

## The global Space shortcut can cancel a native button inside a shadow root
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Register a visible demo with onSpace and focus a native button inside an open custom-element shadow root on the page. Pressing Space reaches window with the custom element as event.target. Because the target check misses the button, the handler cancels its native activation and toggles the demo. The button should retain Space just like a native button in the light DOM.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: control detection uses the retargeted event target
- confidence: sure

## Files read

site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 4 findings, files read: 3 -->
