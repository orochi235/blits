# site.src.api: saturation

Repeated blind reviews of the area `site.src.api` (6 files, 509 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.04. `skulkr scour report site.src.api` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.16 |    $0.01 |     1.3 |
|   2 | codex  |       13 |   5 |       19 |  10 |   9 |       21.8 |    2.8 |    12.8% | $0.22 |    $0.02 |     2.0 |
|   3 | codex  |       12 |   5 |       24 |  15 |   1 |       59.0 |   35.0 |    34.3% | $0.19 |    $0.02 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       24 |       59.0 |   35.0 |    34.3% |       – |
| all sources | Chao2     |         3 |       24 |        3.0 |   35.0 |    34.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                   | first | codex | severity |
|-----|-------------------------------------------------------------------------------|-----------------------------------------|------:|------:|----------|
| D1  | The reference drops public overloads                                          | site/src/api/entries.ts:97 (signature)  |     1 |     3 | medium   |
| D2  | Inline object parameters lose their own documentation                         | site/src/api/entries.ts:81 (params)     |     1 |     1 | low      |
| D3  | Index-only object types print as empty objects                                | site/src/api/print.ts:82 (object)       |     1 |     1 | medium   |
| D4  | Generic defaults disappear from published signatures                          | site/src/api/print.ts:94 (generics)     |     1 |     3 | medium   |
| D5  | Positive mapped modifiers are erased                                          | site/src/api/print.ts:65 (type)         |     1 |     3 | medium   |
| D6  | Function arms are printed without the parentheses required in unions          | site/src/api/print.ts:41 (type)         |     1 |     3 | medium   |
| D7  | Mapped key remapping is absent from the Columns signature                     | site/src/api/print.ts:65 (type)         |     1 |     3 | medium   |
| D8  | Conditional types print as the word conditional                               | site/src/api/print.ts:77 (type)         |     1 |     3 | medium   |
| D9  | Bare member references prefer an unrelated same-named export                  | site/src/api/links.ts:46 (resolve)      |     1 |     1 | medium   |
| D10 | Prose links cannot name inherited members that TypeDoc links support          | site/src/api/links.ts:67 (target)       |     1 |     3 | medium   |
| D11 | Reference-style Markdown links bypass API target resolution                   | site/src/api/prose.ts:15 (linkExports)  |     1 |     1 | low      |
| D12 | Relative page links can be mistaken for API names                             | site/src/api/prose.ts:5 (NAMED)         |     1 |     3 | medium   |
| D13 | Callable interfaces omit their call signatures                                | site/src/api/entries.ts:96 (signature)  |     1 |     2 | medium   |
| D14 | Array printing changes the meaning of keyof element types                     | site/src/api/print.ts:45 (type)         |     1 |     1 | medium   |
| D15 | Class entries omit their constructor arguments                                | site/src/api/entries.ts:140 (entry)     |     2 |     1 | low      |
| D16 | Deprecation badges omit the migration guidance                                | site/src/api/entries.ts:72 (member)     |     2 |     1 | low      |
| D17 | The vec signature drops const tuple inference                                 | site/src/api/print.ts:96 (generics)     |     2 |     1 | low      |
| D18 | Inferred tuple types in VecOf cannot be rendered                              | site/src/api/print.ts:77 (type)         |     2 |     1 | low      |
| D19 | Tuple spreads in VecOf cannot be rendered                                     | site/src/api/print.ts:77 (type)         |     2 |     1 | low      |
| D20 | Mix.plot's member row drops the numeric cell overload                         | site/src/api/entries.ts:65 (member)     |     3 |     1 | medium   |
| D21 | Patch.writes is printed with an invalid readonly type                         | site/src/api/print.ts:45 (type)         |     3 |     1 | medium   |
| D22 | String literal types containing apostrophes are printed as invalid TypeScript | site/src/api/print.ts:54 (type)         |     3 |     1 | low      |
| D23 | Prose autolinking can insert a link into a Markdown reference link            | site/src/api/prose.ts:24 (linkExports)  |     3 |     1 | medium   |
| D24 | Space-only blank lines fail to split doc comment paragraphs                   | site/src/api/entries.ts:46 (paragraphs) |     3 |     1 | low      |
