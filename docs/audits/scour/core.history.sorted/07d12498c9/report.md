# core.history.sorted: saturation

Repeated blind reviews of the area `core.history.sorted` (5 files, 754 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.3%). The next defect should cost about $0.26. `skulkr scour report core.history.sorted` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.3 |
|   2 | codex  |       14 |   5 |       16 |   7 |   9 |       17.4 |    1.4 |     7.8% | $0.30 |    $0.03 |     2.9 |
|   3 | codex  |        9 |   2 |       18 |   6 |   6 |       20.0 |    2.0 |     8.3% | $0.32 |    $0.05 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       20.0 |    2.0 |     8.3% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |    2.0 |     8.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Numbered projections lose earlier input readings while the clock is paused              | src/engine/history/history.ts:265 (recordInput) |     1 |     3 | medium   |
| D2  | Host history misses a field whose undefined-valued key changes                          | src/engine/history/history.ts:45 (same)         |     1 |     3 | medium   |
| D3  | Prototype-named host fields are never recorded                                          | src/engine/history/history.ts:245 (recordHost)  |     1 |     3 | low      |
| D4  | Host history treats different Date values as unchanged                                  | src/engine/history/history.ts:45 (same)         |     1 |     3 | medium   |
| D5  | A cyclic host field makes the second recording throw                                    | src/engine/history/history.ts:51 (same)         |     1 |     3 | medium   |
| D6  | Repeated syncs at one host timestamp accumulate frames without a bound                  | src/engine/history/frames.ts:43 (Frames.push)   |     1 |     2 | medium   |
| D7  | A paused mix retains every band transition after its frames expire                      | src/engine/history/history.ts:303 (recordBands) |     1 |     2 | medium   |
| D8  | Expired subject leavings stay attached to long-lived voices                             | src/engine/history/history.ts:432 (leave)       |     1 |     2 | medium   |
| D9  | Restoring kept values can consume an in-memory store's saved copy                       | src/engine/history/pack.ts:82 (unpackHeld)      |     1 |     2 | medium   |
| D10 | A backdated future motion change can become the starting state of an earlier projection | src/engine/history/then.ts:30 (sampleThen)      |     1 |     3 | medium   |
| D11 | Packing a subject's leaving drops the band transitions needed before it left            | src/engine/history/pack.ts:35 (packHeld)        |     1 |     2 | medium   |
| D12 | Live host updates grow host history without bound during a pause.                       | src/engine/history/history.ts:247 (recordHost)  |     2 |     1 | medium   |
| D13 | Handle writes grow voice control history without bound during a pause.                  | src/engine/history/history.ts:75 (noted)        |     2 |     2 | medium   |
| D14 | Historical motion projection can cache initial runs for every requested ID.             | src/engine/history/then.ts:25 (sampleThen)      |     2 |     1 | medium   |
| D15 | Historical motion sampling drops untimed changes already made by the cut.               | src/engine/history/then.ts:36 (sampleThen)      |     2 |     1 | medium   |
| D16 | Host history treats negative and positive zero as the same value.                       | src/engine/history/history.ts:46 (same)         |     2 |     1 | low      |
| D17 | Host history treats different Map values as unchanged.                                  | src/engine/history/history.ts:48 (same)         |     3 |     1 | medium   |
| D18 | A state serializer that returns undefined loses its state on restore.                   | src/engine/history/pack.ts:69 (unpackHeld)      |     3 |     1 | medium   |
