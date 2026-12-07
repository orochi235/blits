# apps.playground.blits.timingBuilder: saturation

Repeated blind reviews of the area `apps.playground.blits.timingBuilder` (5 files, 932 lines) at the frozen commit
`2e14a20deb`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.1%). The next defect should cost about $0.17. `skulkr scour report apps.playground.blits.timingBuilder` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.35 |    $0.04 |     2.9 |
|   2 | codex  |       14 |   6 |       15 |   7 |   8 |       16.5 |    1.5 |     9.3% | $0.29 |    $0.04 |     2.4 |
|   3 | codex  |       10 |   2 |       17 |   6 |   6 |       19.0 |    2.0 |     9.1% | $0.27 |    $0.05 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       19 |       22.1 |    3.1 |    15.1% |       – |
| all sources | Chao2     |         8 |       19 |        3.0 |    3.1 |    15.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                               | where                                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | Compositions accept easing functions that silently vanish on export                                                  | apps/playground/src/blits/composition.ts:66 (Voice)             |     – |     0 | low      |
| D2  | Spring and glide patches accept an easing field that playback discards                                               | apps/playground/src/blits/composition.ts:45 (PatchSource)       |     – |     0 | low      |
| D3  | A plain name query hides a live host mark that takes over from a voice.                                              | apps/playground/src/blits/timingBuilder.ts:93 (Builder.source)  |     1 |     2 | medium   |
| D4  | An optional cyclic branch blocks an otherwise valid timing wire.                                                     | apps/playground/src/blits/anchor.ts:138 (waitsOnSelf)           |     1 |     3 | medium   |
| D5  | A blend cannot be wired to a host mark named after one of its members.                                               | apps/playground/src/blits/anchor.ts:142 (waitsOnSelf)           |     1 |     2 | medium   |
| D6  | The cycle checker misses a plain owner's dependency on its children.                                                 | apps/playground/src/blits/anchor.ts:158 (waitsOnSelf)           |     1 |     3 | medium   |
| D7  | Moving the selected tag match can leave an anchor waiting on a missing mark.                                         | apps/playground/src/blits/anchor.ts:88 (losesAnchor)            |     1 |     3 | medium   |
| D8  | A zero-period function patch cannot edit hits or marks.                                                              | apps/playground/src/blits/composition.ts:205 (passOf)           |     1 |     3 | medium   |
| D9  | A custom span fit can overlap children while the diagram shows them waiting.                                         | apps/playground/src/blits/timing.ts:143 (timingOf)              |     1 |     3 | low      |
| D10 | The wire cycle check uses row order for blend candidates that are cued together.                                     | apps/playground/src/blits/anchor.ts:133 (waitsOnSelf)           |     1 |     2 | medium   |
| D11 | Placement JSON rejects empty-name queries that playback can resolve.                                                 | apps/playground/src/blits/anchor.ts:206 (queryFault)            |     1 |     2 | low      |
| D12 | A cyclic candidate causes the editor to reject a time-based query even when an independent candidate can satisfy it. | apps/playground/src/blits/anchor.ts:148 (waitsOnSelf)           |     2 |     2 | medium   |
| D13 | The cycle checker reports a self-reference even when the query filters out the asker.                                | apps/playground/src/blits/anchor.ts:141 (waitsOnSelf)           |     2 |     1 | low      |
| D14 | The timing graph draws a plain name anchor from the first match while playback resolves it to the last.              | apps/playground/src/blits/timingBuilder.ts:93 (Builder.source)  |     2 |     1 | medium   |
| D15 | Latest queries count inherited object properties as marks.                                                           | apps/playground/src/blits/timingBuilder.ts:127 (Builder.source) |     2 |     2 | low      |
| D16 | A queue edge points to the previous child's fade-out when the next child starts at pass exhaustion.                  | apps/playground/src/blits/timing.ts:150 (timingOf)              |     2 |     1 | medium   |
| D17 | Wiring an announced mark can silently anchor to a voice with the same name.                                          | apps/playground/src/blits/anchor.ts:43 (markQueryFor)           |     2 |     1 | medium   |
| D18 | Distinct custom mark anchors can collapse into one join edge                                                         | apps/playground/src/blits/timingBuilder.ts:58 (Builder.edge)    |     3 |     1 | low      |
| D19 | A large valid query graph can throw while computing its lead                                                         | apps/playground/src/blits/timing.ts:163 (timingOf)              |     3 |     1 | low      |
