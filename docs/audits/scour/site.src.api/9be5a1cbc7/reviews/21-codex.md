## ProbeOptions drops the behavior documented on its union fields
- where: site/src/api/entries.ts:276 (membersOf)
- scenario: Follow the ProbeOptions link from Mix.probe to learn how a role-only read behaves. The signature shows role and roleWeights but omits that a role with no voices returns the rest pose, that this read keeps no state for later frames, and that the supplied map is emptied before being populated with weights by voice ID. Those details are attached to the fields of the first object arm in src/types/mix.ts. The type-alias entry renders the arm's types and never reads those field comments.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: design
- cause: type alias rendering omits reflection field comments
- confidence: sure

## The glossary links channel scaling and folding to different APIs
- where: site/src/api/links.ts:69 (resolve)
- scenario: Click the inline scale(v, w) in the Scale section of site/src/pages/glossary.mdx:555. It opens the standalone scale signal helper, which takes a signal and range endpoints, even though the paragraph describes Channel.scale. The channel's own fold in the Fold section at line 256 likewise opens the standalone fold export. The prose can disambiguate both with explicit member targets.
- evidence: read
- severity: low
- fix: site/src/pages/glossary.mdx
- size: line
- cause: bare prose labels collide with standalone exports
- confidence: sure

## The Cloned signature loses the abstract constructor constraint
- where: site/src/api/print.ts:188 (object)
- scenario: Read or copy the Cloned conditional type from the reference. The constructor branch in src/types/watch.ts:228 uses abstract new so an abstract class constructor satisfies the condition and is kept as T. The printer writes a plain new construct signature, which an abstract class constructor cannot satisfy, so the displayed type can instead send it through the cloning branches.
- evidence: read
- severity: low
- fix: site/src/api/schema.ts, site/scripts
- size: function
- cause: constructor printing ignores abstractness
- confidence: likely

## Files read

site/src/api/blocks.ts
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/schema.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 8 -->
