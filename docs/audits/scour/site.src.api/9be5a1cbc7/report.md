# site.src.api: saturation

Repeated blind reviews of the area `site.src.api` (6 files, 509 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`, `claude`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.20. `skulkr scour report site.src.api` rewrites this file from the ledger.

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
|   9 | codex  |        4 |   2 |       41 |  27 |   3 |      149.0 |  108.0 |    36.0% | $0.39 |    $0.09 |     2.1 |
|  10 | codex  |        3 |   1 |       42 |  28 |   3 |      159.6 |  117.6 |    36.0% | $0.40 |    $0.10 |     2.1 |
|  11 | codex  |        3 |   2 |       44 |  30 |   3 |      180.4 |  136.4 |    37.2% | $0.51 |    $0.10 |     2.6 |
|  12 | codex  |        5 |   1 |       45 |  29 |   5 |      122.1 |   77.1 |    33.5% | $0.45 |    $0.11 |     2.2 |
|  13 | codex  |        4 |   1 |       46 |  29 |   6 |      110.7 |   64.7 |    31.9% | $0.47 |    $0.12 |     2.6 |
|  14 | codex  |        5 |   1 |       47 |  29 |   6 |      112.1 |   65.1 |    30.2% | $0.44 |    $0.13 |     2.3 |
|  15 | codex  |        3 |   0 |       47 |  28 |   6 |      108.0 |   61.0 |    28.3% | $0.45 |    $0.14 |     2.4 |
|  16 | codex  |        5 |   0 |       47 |  26 |   7 |       92.3 |   45.3 |    24.9% | $0.46 |    $0.15 |     2.8 |
|  17 | codex  |        4 |   1 |       48 |  27 |   7 |       97.0 |   49.0 |    24.9% | $0.44 |    $0.15 |     2.3 |
|  18 | codex  |        4 |   0 |       48 |  26 |   7 |       93.6 |   45.6 |    23.1% | $0.49 |    $0.16 |     2.8 |
|  19 | codex  |        5 |   2 |       50 |  28 |   7 |      103.1 |   53.1 |    23.9% | $0.45 |    $0.16 |     2.4 |
|  20 | codex  |        5 |   0 |       50 |  26 |   9 |       85.7 |   35.7 |    21.1% | $0.47 |    $0.17 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over           | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|----------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex          | Chao2     |         2 |        5 |        5.0 |    0.0 |     0.0% |       – |
| all sources    | Chao2     |        20 |       50 |       20.0 |   90.0 |    64.3% |       – |
| codex × claude | Chapman   |         – |       50 |      140.0 |   90.0 |        – |       1 |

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
| D9  | Bare member references prefer an unrelated same-named export                                                                       | site/src/api/links.ts:46 (resolve)                   |     1 |     3 |      0 | medium   |
| D10 | Prose links cannot name inherited members that TypeDoc links support                                                               | site/src/api/links.ts:67 (target)                    |     1 |     3 |      0 | medium   |
| D11 | Reference-style Markdown links bypass API target resolution                                                                        | site/src/api/prose.ts:15 (linkExports)               |     1 |     1 |      0 | low      |
| D12 | Relative page links can be mistaken for API names                                                                                  | site/src/api/prose.ts:5 (NAMED)                      |     1 |    15 |      0 | medium   |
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
| D25 | Optional methods in inline object types are printed as required                                                                    | site/src/api/print.ts:180 (object)                   |     4 |    16 |      1 | medium   |
| D26 | A defaulted parameter that comes before a required parameter is printed as omittable                                               | site/src/api/print.ts:201 (param)                    |     4 |     1 |      0 | low      |
| D27 | Fields of inline object parameters reuse the same member anchors across different parameters                                       | site/src/api/entries.ts:122 (paramsOf)               |     4 |     3 |      0 | low      |
| D28 | The reference leaves out the doc comment explaining the numeric vec overload                                                       | site/src/api/entries.ts:177 (entry)                  |     4 |     3 |      0 | medium   |
| D29 | Inline code for a chained call can link to the first call in the chain                                                             | site/src/api/links.ts:51 (resolve)                   |     4 |     5 |      0 | low      |
| D30 | TypeDoc links that select an overload get no anchor                                                                                | site/src/api/links.ts:90 (hrefForLink)               |     4 |     1 |      0 | low      |
| D31 | When a member is inherited through more than one path, which copy a link points to depends on the order of the exports             | site/src/api/links.ts:22 (inherited member indexing) |     5 |     2 |      0 | medium   |
| D32 | The OffLane reason list is merged into a single paragraph instead of being kept as separate items                                  | site/src/api/entries.ts:53 (paragraphs)              |     5 |     1 |      0 | low      |
| D33 | Exported interfaces lose their index signatures in the reference                                                                   | site/src/api/entries.ts:162 (calls)                  |     5 |     2 |      0 | medium   |
| D34 | Wrapping a long signature onto several lines puts a trailing comma after a rest parameter, which TypeScript forbids                | site/src/api/print.ts:215 (head)                     |     6 |     2 |      0 | low      |
| D35 | Readonly fields of an inline-object parameter get rows named with the modifier, e.g. `opts.readonly foo`                           | site/src/api/entries.ts:134 (paramsOf)               |     7 |     0 |      1 | low      |
| D36 | Accessor members are given the type `unknown` and lose their doc comment                                                           | site/src/api/entries.ts:103 (member)                 |     7 |     0 |      1 | low      |
| D37 | The signature line-break threshold leaves out the `: ` or ` => ` before the return type, so lines that are too long stay unwrapped | site/src/api/print.ts:213 (head)                     |     7 |     0 |      1 | low      |
| D38 | A type-parameter reference with the same name as an export is linked to that export                                                | site/src/api/print.ts:38 (type, case 'reference')    |     7 |     0 |      1 | low      |
| D39 | A bare cue() link written as the reference documents does not resolve to any target                                                | site/src/api/links.ts:80 (resolve)                   |     8 |     1 |      0 | low      |
| D40 | The Signal reference drops the doc comment attached to its call signature                                                          | site/src/api/entries.ts:222 (entry)                  |     9 |     1 |      0 | low      |
| D41 | The parameter table can apply an earlier overload's parameter contract to a later overload                                         | site/src/api/entries.ts:113 (params)                 |     9 |     3 |      0 | medium   |
| D42 | The Signal entry shows its call signature's note in place of the interface's own description, which is lost                        | site/src/api/entries.ts:222 (entry)                  |    10 |     5 |      0 | medium   |
| D43 | Type queries (typeof X) are printed as `typeof unknown`, as in LayerMode                                                           | site/src/api/print.ts:82 (type)                      |    11 |     1 |      0 | medium   |
| D44 | Inherited members with no source row are left out of the Tween and ArcVoice entries                                                | site/src/api/entries.ts:239 (entry)                  |    11 |     2 |      0 | medium   |
| D45 | Inline code naming a generic call (with type arguments) in the glossary resolves to no API target, so it gets no link              | site/src/api/links.ts:71 (resolve)                   |    12 |     2 |      0 | low      |
| D46 | Named API links reject public properties of exported constants, so links to them do not resolve                                    | site/src/api/links.ts:94 (target)                    |    13 |     2 |      0 | low      |
| D47 | Construct signatures are dropped from exported interfaces and object type aliases in the reference                                 | site/src/api/entries.ts:186 (calls)                  |    14 |     1 |      0 | low      |
| D48 | A tuple spread of a conditional type in VecOf is printed without the parentheses the conditional needs                             | site/src/api/print.ts:103 (type)                     |    17 |     1 |      0 | medium   |
| D49 | Inherited API rows show the base's generic type parameters instead of the concrete type arguments the inheriting type supplies     | site/src/api/entries.ts:251 (entry)                  |    19 |     2 |      0 | medium   |
| D50 | Inline code inside an MDX/HTML anchor is autolinked again, nesting a second link inside the existing one                           | site/src/api/prose.ts:32 (linkExports)               |    19 |     2 |      0 | low      |
