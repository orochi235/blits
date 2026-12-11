# site.src.api: saturation

Repeated blind reviews of the area `site.src.api` (6 files, 509 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`, `claude`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.24. `skulkr scour report site.src.api` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.16 |    $0.01 |     1.3 |
|   2 | codex  |       13 |   5 |       19 |  10 |   9 |       21.8 |    2.8 |    12.8% | $0.22 |    $0.02 |     2.0 |
|   3 | codex  |       12 |   5 |       24 |  15 |   1 |       59.0 |   35.0 |    34.3% | $0.19 |    $0.02 |     1.7 |
|   4 | codex  |        7 |   6 |       30 |  21 |   1 |      108.8 |   78.8 |    42.4% | $0.36 |    $0.03 |     2.1 |
|   5 | codex  |        7 |   3 |       33 |  20 |   5 |       65.0 |   32.0 |    32.3% | $0.50 |    $0.04 |     2.8 |
|   6 | codex  |        6 |   1 |       34 |  20 |   3 |       89.6 |   55.6 |    30.9% | $0.39 |    $0.05 |     1.8 |
|   7 | claude |        5 |   4 |       38 |  24 |   3 |      120.3 |   82.3 |    34.9% | $1.01 |    $0.07 |     2.2 |
|   8 | codex  |        3 |   1 |       39 |  25 |   3 |      130.1 |   91.1 |    35.0% | $0.43 |    $0.08 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over           | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|----------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| claude         | Chao2     |         1 |        5 |          – |      – |        – |       – |
| codex          | Chao2     |         1 |        3 |          – |      – |        – |       – |
| all sources    | Chao2     |         8 |       39 |        8.0 |   91.1 |    35.0% |       – |
| codex × claude | Chapman   |         – |       39 |      107.0 |   68.0 |        – |       1 |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                             | where                                                | first | codex | claude | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------|------:|------:|-------:|----------|
| D1  | The reference drops public overloads                                                                                               | site/src/api/entries.ts:97 (signature)               |     1 |     3 |      0 | medium   |
| D2  | Inline object parameters lose their own documentation                                                                              | site/src/api/entries.ts:81 (params)                  |     1 |     1 |      0 | low      |
| D3  | Index-only object types print as empty objects                                                                                     | site/src/api/print.ts:82 (object)                    |     1 |     1 |      0 | medium   |
| D4  | Generic defaults disappear from published signatures                                                                               | site/src/api/print.ts:94 (generics)                  |     1 |     3 |      0 | medium   |
| D5  | Positive mapped modifiers are erased                                                                                               | site/src/api/print.ts:65 (type)                      |     1 |     3 |      0 | medium   |
| D6  | Function arms are printed without the parentheses required in unions                                                               | site/src/api/print.ts:41 (type)                      |     1 |     3 |      0 | medium   |
| D7  | Mapped key remapping is absent from the Columns signature                                                                          | site/src/api/print.ts:65 (type)                      |     1 |     3 |      0 | medium   |
| D8  | Conditional types print as the word conditional                                                                                    | site/src/api/print.ts:77 (type)                      |     1 |     3 |      0 | medium   |
| D9  | Bare member references prefer an unrelated same-named export                                                                       | site/src/api/links.ts:46 (resolve)                   |     1 |     1 |      0 | medium   |
| D10 | Prose links cannot name inherited members that TypeDoc links support                                                               | site/src/api/links.ts:67 (target)                    |     1 |     3 |      0 | medium   |
| D11 | Reference-style Markdown links bypass API target resolution                                                                        | site/src/api/prose.ts:15 (linkExports)               |     1 |     1 |      0 | low      |
| D12 | Relative page links can be mistaken for API names                                                                                  | site/src/api/prose.ts:5 (NAMED)                      |     1 |     6 |      0 | medium   |
| D13 | Callable interfaces omit their call signatures                                                                                     | site/src/api/entries.ts:96 (signature)               |     1 |     2 |      0 | medium   |
| D14 | Array printing changes the meaning of keyof element types                                                                          | site/src/api/print.ts:45 (type)                      |     1 |     1 |      0 | medium   |
| D15 | Class entries omit their constructor arguments                                                                                     | site/src/api/entries.ts:140 (entry)                  |     2 |     1 |      0 | low      |
| D16 | Deprecation badges omit the migration guidance                                                                                     | site/src/api/entries.ts:72 (member)                  |     2 |     1 |      0 | low      |
| D17 | The vec signature drops const tuple inference                                                                                      | site/src/api/print.ts:96 (generics)                  |     2 |     1 |      0 | low      |
| D18 | Inferred tuple types in VecOf cannot be rendered                                                                                   | site/src/api/print.ts:77 (type)                      |     2 |     1 |      0 | low      |
| D19 | Tuple spreads in VecOf cannot be rendered                                                                                          | site/src/api/print.ts:77 (type)                      |     2 |     1 |      0 | low      |
| D20 | Mix.plot's member row drops the numeric cell overload                                                                              | site/src/api/entries.ts:65 (member)                  |     3 |     1 |      0 | medium   |
| D21 | Patch.writes is printed with an invalid readonly type                                                                              | site/src/api/print.ts:45 (type)                      |     3 |     1 |      0 | medium   |
| D22 | String literal types containing apostrophes are printed as invalid TypeScript                                                      | site/src/api/print.ts:54 (type)                      |     3 |     1 |      0 | low      |
| D23 | Prose autolinking can insert a link into a Markdown reference link                                                                 | site/src/api/prose.ts:24 (linkExports)               |     3 |     1 |      0 | medium   |
| D24 | Space-only blank lines fail to split doc comment paragraphs                                                                        | site/src/api/entries.ts:46 (paragraphs)              |     3 |     1 |      0 | low      |
| D25 | Optional methods in inline object types are printed as required                                                                    | site/src/api/print.ts:180 (object)                   |     4 |     4 |      1 | medium   |
| D26 | A defaulted parameter that comes before a required parameter is printed as omittable                                               | site/src/api/print.ts:201 (param)                    |     4 |     1 |      0 | low      |
| D27 | Fields of inline object parameters reuse the same member anchors across different parameters                                       | site/src/api/entries.ts:122 (paramsOf)               |     4 |     3 |      0 | low      |
| D28 | The reference leaves out the doc comment explaining the numeric vec overload                                                       | site/src/api/entries.ts:177 (entry)                  |     4 |     3 |      0 | medium   |
| D29 | Inline code for a chained call can link to the first call in the chain                                                             | site/src/api/links.ts:51 (resolve)                   |     4 |     2 |      0 | low      |
| D30 | TypeDoc links that select an overload get no anchor                                                                                | site/src/api/links.ts:90 (hrefForLink)               |     4 |     1 |      0 | low      |
| D31 | When a member is inherited through more than one path, which copy a link points to depends on the order of the exports             | site/src/api/links.ts:22 (inherited member indexing) |     5 |     2 |      0 | medium   |
| D32 | The OffLane reason list is merged into a single paragraph instead of being kept as separate items                                  | site/src/api/entries.ts:53 (paragraphs)              |     5 |     1 |      0 | low      |
| D33 | Exported interfaces lose their index signatures in the reference                                                                   | site/src/api/entries.ts:162 (calls)                  |     5 |     1 |      0 | low      |
| D34 | Wrapping a long signature onto several lines puts a trailing comma after a rest parameter, which TypeScript forbids                | site/src/api/print.ts:215 (head)                     |     6 |     1 |      0 | low      |
| D35 | Readonly fields of an inline-object parameter get rows named with the modifier, e.g. `opts.readonly foo`                           | site/src/api/entries.ts:134 (paramsOf)               |     7 |     0 |      1 | low      |
| D36 | Accessor members are given the type `unknown` and lose their doc comment                                                           | site/src/api/entries.ts:103 (member)                 |     7 |     0 |      1 | low      |
| D37 | The signature line-break threshold leaves out the `: ` or ` => ` before the return type, so lines that are too long stay unwrapped | site/src/api/print.ts:213 (head)                     |     7 |     0 |      1 | low      |
| D38 | A type-parameter reference with the same name as an export is linked to that export                                                | site/src/api/print.ts:38 (type, case 'reference')    |     7 |     0 |      1 | low      |
| D39 | A bare cue() link written as the reference documents does not resolve to any target                                                | site/src/api/links.ts:80 (resolve)                   |     8 |     1 |      0 | low      |
