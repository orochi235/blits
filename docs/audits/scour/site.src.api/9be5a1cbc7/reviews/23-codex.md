## Cloned’s abstract-constructor test is rendered as a function type
- where: site/src/api/print.ts:143 (isArrow)
- scenario: Open the reference for `Cloned<T>` from `src/types/watch.ts`. Its first conditional tests both a callable and an `abstract new (...args: never[]) => unknown` constructor so class values pass through. The renderer treats the single constructor signature as an ordinary arrow, dropping `abstract new` and making the constructor arm look like the callable arm.
- evidence: read
- severity: medium
- fix: site/src/api/schema.ts
- size: function
- cause: constructor signatures classified as calls
- confidence: likely

## Parameter names in API prose can link to unrelated factory functions
- where: site/src/api/links.ts:69 (resolve)
- scenario: Read `Ticker.add` in the reference. Its comment begins “Syncs \`mix\` every frame” and refers to the supplied mix argument, but the bare-name lookup links that span to the `mix()` factory. The same lookup sends the `mix` argument mentioned by `Transport.has` to the factory.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts, site/src/components/Parts.astro
- size: design
- cause: resolver lacks parameter scope
- confidence: sure

## Files read

site/src/api/blocks.ts
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/schema.ts
site/src/api/typedoc.ts

<!-- done: 2 findings, files read: 8 -->

