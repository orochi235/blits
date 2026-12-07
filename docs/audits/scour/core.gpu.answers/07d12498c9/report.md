# core.gpu.answers: saturation

Repeated blind reviews of the area `core.gpu.answers` (4 files, 549 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report core.gpu.answers` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.32 |    $0.05 |     1.8 |
|   2 | codex  |       10 |   4 |       11 |   5 |   6 |       12.0 |    1.0 |     8.7% | $0.32 |    $0.06 |     2.0 |
|   3 | codex  |        9 |   4 |       15 |   9 |   2 |       28.5 |   13.5 |    29.5% | $0.24 |    $0.06 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       28.5 |   13.5 |    29.5% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |   13.5 |    29.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                           | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A CPU probe after a drop can restore the GPU's discarded target answer                   | src/gpu/answers.ts:73 (Answers.forget)          |     1 |     3 | medium   |
| D2  | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects | src/gpu/met.ts:60 (Met.clear)                   |     1 |     3 | medium   |
| D3  | A fully faded-out subject still has a motion clock from its old GPU fold                 | src/gpu/met.ts:32 (Met constructor)             |     1 |     1 | medium   |
| D4  | Fade-to-rest voices can remain active indefinitely on a GPU-only read path               | src/gpu/eligible.ts:73 (why)                    |     1 |     2 | medium   |
| D5  | A role with two opposite angles can fold 180 degrees away from the CPU result            | src/gpu/eligible.ts:180 (meanTurns)             |     1 |     3 | medium   |
| D6  | A role can fold at the wrong position when its first member writes another channel       | src/gpu/eligible.ts:146 (eligibility)           |     1 |     2 | medium   |
| D7  | GPU device loss leaves CPU target and stagger hooks attached                             | src/gpu/answers.ts:88 (Answers.of)              |     1 |     3 | medium   |
| D8  | A subject's positive weight can keep a motion change pending on the GPU.                 | src/gpu/unread.ts:38 (unreadOf)                 |     2 |     1 | low      |
| D9  | Seeking backward can leave the GPU using target membership from after a drop.            | src/gpu/answers.ts:157 (Answers.unnamed)        |     2 |     1 | medium   |
| D10 | Seeking backward can retain GPU-only subject meetings and drops from the future.         | src/gpu/met.ts:33 (Met constructor unheld hook) |     2 |     1 | medium   |
| D11 | Inspecting GPU channels can lock in target answers for a voice that stays on the CPU.    | src/gpu/eligible.ts:100 (why)                   |     2 |     1 | medium   |
| D12 | Filtering out a CPU-only role member can reorder GPU layers                              | src/gpu/eligible.ts:150 (eligibility)           |     3 |     1 | medium   |
| D13 | Buffer accounting rejects unrelated channels using space already freed                   | src/gpu/eligible.ts:208 (within)                |     3 |     1 | low      |
| D14 | Finite JavaScript delays can become infinite GPU delays                                  | src/gpu/eligible.ts:101 (why)                   |     3 |     1 | low      |
| D15 | Motion changes can commit at a weight that the GPU rounds to zero                        | src/gpu/unread.ts:38 (unreadOf)                 |     3 |     1 | low      |
