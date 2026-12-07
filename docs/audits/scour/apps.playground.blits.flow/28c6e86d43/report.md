# apps.playground.blits.flow: saturation

Repeated blind reviews of the area `apps.playground.blits.flow` (4 files, 598 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report apps.playground.blits.flow` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.38 |    $0.06 |     2.8 |
|   2 | codex  |        7 |   4 |       10 |   7 |   3 |       14.1 |    4.1 |    29.0% | $0.30 |    $0.07 |     2.3 |
|   3 | codex  |        9 |   5 |       15 |  11 |   1 |       33.3 |   18.3 |    45.8% | $0.35 |    $0.07 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       18 |       34.8 |   16.8 |    34.2% |       – |
| all sources | Chao2     |         6 |       18 |        3.0 |   16.8 |    34.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                               | where                                                         | first | codex | severity |
|-----|--------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A callback-local level function is drawn as a composition level                      | apps/playground/src/blits/flowSignals.ts:103 (Builder.signal) |     – |     0 | medium   |
| D2  | Parenthesizing a signal's callee hides the operator in the flow                      | apps/playground/src/blits/flowSignals.ts:20 (calleeOf)        |     – |     0 | low      |
| D3  | Strict-mode syntax errors can still produce wireable weight nodes                    | apps/playground/src/blits/flowSignals.ts:47 (parse)           |     2 |     1 | low      |
| D4  | A nested share signal cannot be wired from the flow                                  | apps/playground/src/blits/flowSignals.ts:8 (OPS)              |     – |     0 | low      |
| D5  | Parenthesizing a literal level argument hides its dependency in the flow diagram.    | apps/playground/src/blits/flowSignals.ts:29 (levelNameOf)     |     – |     0 | low      |
| D6  | Signal calls that use standard JavaScript globals cannot be wired to another weight. | apps/playground/src/blits/flowSignals.ts:123 (Builder.signal) |     – |     0 | low      |
| D7  | Flow diagrams omit signal dependencies beneath ordinary expression nodes             | apps/playground/src/blits/flowSignals.ts:141 (Builder.inputs) |     – |     0 | medium   |
| D8  | Both sends a boxed group's weight to a port the box does not have                    | apps/playground/src/blits/both.ts:54 (bothOf)                 |     1 |     1 | medium   |
| D9  | A level named by a template literal disappears from its fold                         | apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)     |     1 |     3 | low      |
| D10 | A signal built with input cannot be reused from a stagger in Both                    | apps/playground/src/blits/flowSignals.ts:64 (OPS)             |     1 |     1 | low      |
| D11 | Signal labels erase spread options                                                   | apps/playground/src/blits/flowSignals.ts:93 (argText)         |     1 |     3 | low      |
| D12 | Imported names and IDs can collide and silently drop a flow edge                     | apps/playground/src/blits/flowSignals.ts:123 (Builder.edge)   |     1 |     3 | low      |
| D13 | An explicit zero fade-in is hidden even when it changes rise behavior                | apps/playground/src/blits/params.ts:77 (clockParams)          |     1 |     1 | low      |
| D14 | Boxing a group can erase its fault indicator.                                        | apps/playground/src/blits/both.ts:25 (bothOf)                 |     2 |     1 | low      |
| D15 | Patch expressions do not contribute their signal dependencies to the flow.           | apps/playground/src/blits/flow.ts:86 (flowOf)                 |     2 |     1 | medium   |
| D16 | Custom span fits all display the same value.                                         | apps/playground/src/blits/params.ts:106 (fitText)             |     2 |     2 | low      |
| D17 | Blend steps show the selector as each member's weight                                | apps/playground/src/blits/flow.ts:88 (flowOf)                 |     3 |     1 | medium   |
| D18 | Both leaves a grouped voice's processing steps outside its group                     | apps/playground/src/blits/both.ts:25 (bothOf)                 |     3 |     1 | low      |
| D19 | An extracted signal can lose the receiver its callback captures                      | apps/playground/src/blits/flowSignals.ts:173 (Builder.signal) |     3 |     1 | low      |
| D20 | The diagram drops the output function from function patch parameters                 | apps/playground/src/blits/params.ts:41 (patchParams)          |     3 |     1 | low      |
| D21 | Motion parameters flatten vector bounds into a single list                           | apps/playground/src/blits/params.ts:53 (patchParams)          |     3 |     1 | low      |
