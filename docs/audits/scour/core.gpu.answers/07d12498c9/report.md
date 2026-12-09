# core.gpu.answers: saturation

Repeated blind reviews of the area `core.gpu.answers` (4 files, 549 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.28. `skulkr scour report core.gpu.answers` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.32 |    $0.05 |     1.8 |
|   2 | codex  |       10 |   4 |       11 |   5 |   6 |       12.0 |    1.0 |     8.7% | $0.32 |    $0.06 |     2.0 |
|   3 | codex  |        9 |   4 |       15 |   9 |   2 |       28.5 |   13.5 |    29.5% | $0.24 |    $0.06 |     1.7 |
|   4 | codex  |        8 |   6 |       21 |  13 |   4 |       36.8 |   15.8 |    32.7% | $0.55 |    $0.07 |     3.2 |
|   5 | codex  |        5 |   0 |       21 |   9 |   7 |       25.6 |    4.6 |    17.1% | $0.49 |    $0.09 |     2.1 |
|   6 | codex  |        7 |   1 |       22 |   8 |   5 |       27.3 |    5.3 |    14.2% | $0.54 |    $0.11 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         6 |       22 |        6.0 |    5.3 |    14.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                             | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | A CPU probe after a drop can restore the GPU's discarded target answer                                             | src/gpu/answers.ts:73 (Answers.forget)            |     1 |     3 | medium   |
| D2  | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                           | src/gpu/met.ts:60 (Met.clear)                     |     1 |     3 | medium   |
| D3  | A fully faded-out subject still has a motion clock from its old GPU fold                                           | src/gpu/met.ts:32 (Met constructor)               |     1 |     2 | medium   |
| D4  | Fade-to-rest voices can remain active indefinitely on a GPU-only read path                                         | src/gpu/eligible.ts:73 (why)                      |     1 |     2 | medium   |
| D5  | A role with two opposite angles can fold 180 degrees away from the CPU result                                      | src/gpu/eligible.ts:180 (meanTurns)               |     1 |     3 | medium   |
| D6  | A role can fold at the wrong position when its first member writes another channel                                 | src/gpu/eligible.ts:146 (eligibility)             |     1 |     2 | medium   |
| D7  | GPU device loss leaves CPU target and stagger hooks attached                                                       | src/gpu/answers.ts:88 (Answers.of)                |     1 |     3 | medium   |
| D8  | A subject's positive weight can keep a motion change pending on the GPU.                                           | src/gpu/unread.ts:38 (unreadOf)                   |     2 |     1 | low      |
| D9  | Seeking backward can leave the GPU using target membership from after a drop.                                      | src/gpu/answers.ts:157 (Answers.unnamed)          |     2 |     3 | medium   |
| D10 | Seeking backward can retain GPU-only subject meetings and drops from the future.                                   | src/gpu/met.ts:33 (Met constructor unheld hook)   |     2 |     1 | medium   |
| D11 | Inspecting GPU channels can lock in target answers for a voice that stays on the CPU.                              | src/gpu/eligible.ts:100 (why)                     |     2 |     1 | medium   |
| D12 | Filtering out a CPU-only role member can reorder GPU layers                                                        | src/gpu/eligible.ts:150 (eligibility)             |     3 |     1 | medium   |
| D13 | Buffer accounting rejects unrelated channels using space already freed                                             | src/gpu/eligible.ts:208 (within)                  |     3 |     1 | low      |
| D14 | Finite JavaScript delays can become infinite GPU delays                                                            | src/gpu/eligible.ts:101 (why)                     |     3 |     1 | low      |
| D15 | Motion changes can commit at a weight that the GPU rounds to zero                                                  | src/gpu/unread.ts:38 (unreadOf)                   |     3 |     1 | low      |
| D16 | An uncommitted GPU answer survives a CPU meeting that contradicts it                                               | src/gpu/answers.ts:95 (Answers.of)                |     4 |     3 | medium   |
| D17 | A seek landing between two folds erases the earlier GPU meeting                                                    | src/gpu/met.ts:64 (Met constructor seek listener) |     4 |     3 | medium   |
| D18 | Registering one subject repeatedly can give its rows different stagger delays                                      | src/gpu/answers.ts:174 (Answers.answer)           |     4 |     3 | medium   |
| D19 | A seek landing between two drops brings back a subject the earlier drop released                                   | src/gpu/met.ts:61 (Met constructor seek listener) |     4 |     2 | medium   |
| D20 | GPU subject rows leave a zero-weight spring's clock unstarted                                                      | src/gpu/eligible.ts:53 (idle)                     |     4 |     3 | medium   |
| D21 | Dropping one subject makes a CPU probe forget a different subject's GPU answer                                     | src/gpu/answers.ts:81 (Answers.forget)            |     4 |     2 | medium   |
| D22 | Unregistering the last subjects leaves their old row map referenced by live voices, so it is never released        | src/gpu/answers.ts:53 (Answers.register)          |     6 |     1 | medium   |
| D23 | Small subject lists leave most subjects out of the twin check                                                      | src/gpu/twins.ts:28 (sample)                      |     – |     0 | medium   |
| D24 | The twin check misses non-finite disagreements                                                                     | src/gpu/twins.ts:53 (compare)                     |     – |     0 | medium   |
| D25 | Twin checks conflate discrepancies from different runners                                                          | src/gpu/twins.ts:41 (compare)                     |     – |     0 | medium   |
| D26 | A refused twin map permanently consumes the runner's check                                                         | src/gpu/twins.ts:87 (Twins.after)                 |     – |     0 | low      |
| D27 | Development twin sampling runs unrelated CPU patch side effects.                                                   | src/gpu/twins.ts:35 (sample)                      |     – |     0 | medium   |
| D28 | Twin checks leave their staging buffers alive after close                                                          | src/gpu/twins.ts:78 (compare)                     |     – |     0 | medium   |
| D29 | The twin check keeps a key for every shader it has ever checked, so its memory grows without bound                 | src/gpu/twins.ts:128 (Twins.after)                |     – |     0 | low      |
| D30 | A runner's twin check can run and pass before the runner has contributed any values, so it is never really checked | src/gpu/twins.ts:126 (Twins.after)                |     – |     0 | medium   |
| D31 | The twin check falsely warns when f32 timing crosses a supported discontinuity.                                    | src/gpu/twins.ts:60 (differs)                     |     – |     0 | low      |
| D32 | Once one output of a runner has been twin-checked, later checks of that runner's other outputs are skipped         | src/gpu/twins.ts:173 (Twins.after)                |     – |     0 | low      |
