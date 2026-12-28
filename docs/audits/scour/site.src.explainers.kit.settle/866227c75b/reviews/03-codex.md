## The explainer settle mix runs on a separate transport
- where: site/src/explainers/kit/settle.ts:26 (Settle.constructor)
- scenario: Open an explainer with a replay player and let it lose focus. Its settle mix is created on its own implicit transport and driven separately, although CLAUDE.md requires mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: independent settle transport
- confidence: sure

## Explainer settling computes animation values outside blits
- where: site/src/explainers/kit/settle.ts:162 (settled)
- scenario: Blur a playing explainer. Each fade frame manually scales the held pose and ledger solos, refolds multiplication and updates opacity. These animated values are missing from the mix's output and cannot be inspected there, in violation of CLAUDE.md's requirement to use voices and weights for demo motion.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: pose animation in frame processing
- confidence: sure

## Equal solo product and mixed value can disguise a role fold
- where: site/src/explainers/kit/settle.ts:187 (settled)
- scenario: Use the same-role mul scene exercised by settle.test.ts with two half-weight voices emitting 0.5 and 2. The solos are 0.75 and 1.5, whose product 1.125 differs from the role's 1.25, but changing the second patch to emit 1.5 and both weights to 1 while the first emits 0.75 gives both product and role average 1.125. At half settle the function returns 1.09375 by multiplying the settled solos, while settling the role result gives 1.0625.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: fold provenance inferred from numeric equality
- confidence: sure

## Rest-less contributions survive below their effective off weight
- where: site/src/explainers/kit/settle.ts:168 (settled)
- scenario: Give a ledger scene a last() channel with band on 0.4 and off 0.25. Let a voice establish a tag and fade to weight 0.5 before the window blurs. At settle weight 0.4 its displayed effective weight is 0.2, but the tag remains in both the stage pose and ledger solo because the code compares 0.4 to off. The mix would switch the tag off at that effective weight.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: global fade used in place of effective contribution weight
- confidence: sure

## A held Space can stop scrolling when a demo enters view
- where: site/src/explainers/kit/space.ts:37 (onKey)
- scenario: With focus on the page body and the next explainer just below the viewport, press and hold Space. The first keydown scrolls the page and exposes the explainer. Repeated keydowns then cancel scrolling because a demo is now visible, even though that press never toggled one.
- evidence: read
- severity: low
- size: function
- cause: repeat ownership recalculated from current viewport
- confidence: sure

## Releasing a Space registration twice can remove a later registration
- where: site/src/explainers/kit/space.ts:50 (onSpace)
- scenario: Register a Toggleable, release it, then register the same object again when its demo resumes. If the first owner's teardown calls its release again, it deletes the new registration and Space no longer reaches the visible demo.
- evidence: read
- severity: low
- size: function
- cause: cleanup keyed by demo identity rather than registration
- confidence: sure

## Files read
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 6 findings, files read: 3 -->
