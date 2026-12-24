# core.time.trim: saturation

Repeated blind reviews of the area `core.time.trim` (3 files, 875 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.97). The next defect should cost about $0.27. `skulkr scour report core.time.trim` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.16 |    $0.05 |     1.5 |
|   2 | codex  |        4 |   3 |        6 |   5 |   1 |        8.5 |    2.5 |    51.0% | $0.29 |    $0.07 |     2.2 |
|   3 | codex  |        3 |   0 |        6 |   3 |   2 |        7.5 |    1.5 |    18.0% | $0.22 |    $0.11 |     1.7 |
|   4 | codex  |        2 |   2 |        8 |   5 |   2 |       12.7 |    4.7 |    32.9% | $0.25 |    $0.11 |     2.3 |
|   5 | codex  |        3 |   2 |       10 |   6 |   3 |       14.8 |    4.8 |    32.0% | $0.35 |    $0.13 |     3.3 |
|   6 | codex  |        2 |   1 |       11 |   6 |   4 |       14.8 |    3.8 |    27.9% | $0.29 |    $0.14 |     2.8 |
|   7 | codex  |        2 |   1 |       12 |   7 |   3 |       19.0 |    7.0 |    32.2% | $0.42 |    $0.16 |     4.0 |
|   8 | codex  |        3 |   1 |       13 |   7 |   4 |       18.4 |    5.4 |    27.4% | $0.43 |    $0.18 |     2.9 |
|   9 | codex  |        2 |   1 |       14 |   7 |   5 |       18.4 |    4.4 |    24.7% | $0.22 |    $0.19 |     1.7 |
|  10 | codex  |        4 |   2 |       16 |   8 |   5 |       21.8 |    5.8 |    25.1% | $0.33 |    $0.18 |     2.6 |
|  11 | codex  |        1 |   0 |       16 |   8 |   4 |       23.3 |    7.3 |    25.1% | $0.24 |    $0.20 |     1.9 |
|  12 | codex  |        3 |   1 |       17 |   9 |   3 |       29.4 |   12.4 |    26.5% | $0.23 |    $0.20 |     1.9 |
|  13 | codex  |        2 |   1 |       18 |  10 |   3 |       33.4 |   15.4 |    28.0% | $0.30 |    $0.21 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       12 |       21.4 |    9.4 |    28.3% |       – |
| all sources | Chao2     |        13 |       18 |       13.0 |   15.4 |    28.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                       | where                                                                       | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|------:|------:|----------|
| D1  | A coincident child clock write hides an owner's backward seek from trim                                      | src/engine/time/trim.ts:112 (legsOf)                                        |     1 |     3 | medium   |
| D2  | Joining across an omitted flat stretch can move an exact origin                                              | src/engine/time/trim.ts:403 (joined)                                        |     1 |     1 | medium   |
| D3  | Turning a ramp restamps an old seek that is still ahead of the voice                                         | src/engine/time/stints.ts:277 (turned)                                      |     1 |     1 | medium   |
| D4  | Trimming protects the wrong pass of marks for a voice that starts backward                                   | src/engine/time/trim.ts:485 (zonesIn)                                       |     2 |     2 | medium   |
| D5  | Waking retimes clock writes from before the mix went to sleep                                                | src/engine/time/stints.ts:331 (wokeStints)                                  |     2 |     2 | medium   |
| D6  | Trimming misses an owner's turn when an ancestor runs back over a saved rate change                          | src/engine/time/trim.ts:205 (breaksOf)                                      |     2 |     1 | medium   |
| D7  | Waking after a rate write moves an earlier seek's record rebuild                                             | src/engine/time/stints.ts:333 (wokeStints)                                  |     4 |     4 | medium   |
| D8  | Trimming can lose the last arrival at an end when the clock later rests exactly there                        | src/engine/time/trim.ts:281 (endings)                                       |     4 |     4 | medium   |
| D9  | Trimming can erase a forward seek that reset a subject's origin                                              | src/engine/time/trim.ts:414 (joined)                                        |     5 |     3 | medium   |
| D10 | A long retained owner history can throw during a child clock write                                           | src/engine/time/trim.ts:222 (breaksOf)                                      |     5 |     4 | medium   |
| D11 | Trimming misses readings just before a nested owner runs back out of its start                               | src/engine/time/trim.ts:89 (localAt)                                        |     6 |     1 | medium   |
| D12 | Trimming shifts the backward crossing used by a record frozen before its start                               | src/engine/time/trim.ts:270 (endsOf)                                        |     7 |     1 | medium   |
| D13 | The oldest history entry can leave a child clock used later in that same window unprotected from trimming    | src/engine/time/stints.ts:204 (trim)                                        |     8 |     2 | medium   |
| D14 | An owned voice can keep every clock indefinitely with a rolling history window, so trimming never frees them | src/engine/time/stints.ts:204 (trim)                                        |     9 |     1 | medium   |
| D15 | Trimming can erase a reverse-started voice's last forward mark crossing                                      | src/engine/time/trim.ts:67 (trimmed), src/engine/time/trim.ts:277 (endings) |    10 |     1 | medium   |
| D16 | A reconstructed owned stint loses the range of a write made while its owner ran backward                     | src/engine/time/stints.ts:163 (stintsBy)                                    |    10 |     1 | low      |
| D17 | A clock write at an owner's automatic jump can date the child's old clock on the far side of the jump        | src/engine/time/trim.ts:123 (legsOf)                                        |    12 |     1 | medium   |
| D18 | Trimming forgets the played portions of clocks restored from older owned-voice stores                        | src/engine/time/trim.ts:103 (legsOf)                                        |    13 |     1 | medium   |
